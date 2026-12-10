import bcrypt from 'bcryptjs';
import User from '../../models/User.js';
import Role from '../../models/Role.js';
import Permission from '../../models/Permission.js';
import RolePermission from '../../models/RolePermission.js';
import Station from '../../models/Station.js';
import Operator from '../../models/Operator.js';
import RefreshSession from '../../models/RefreshSession.js';
import AppError from '../../utils/AppError.js';
import { DEFAULT_ROLE_ACTIONS } from '../../constants/permissions.js';
import { writeAudit } from '../../services/audit/auditService.js';
import { emitResourceChange } from '../../services/realtime/realtimeService.js';
import { nextPrefixedCode } from '../../services/sequence/sequenceService.js';
import { protectedMediaPath } from '../../utils/media.js';
import { resolveStationId } from '../../utils/referenceResolver.js';

const roleDto = (role) => ({
  id: String(role._id),
  code: role.code || '',
  key: role.key,
  name: role.name,
  description: role.description || '',
  modules: role.modules || [],
  systemRole: !!role.systemRole,
  active: !!role.active
});

const userDto = (user, role) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: role?.name || '',
  roleKey: role?.key || '',
  roleId: role ? String(role._id) : '',
  stationId: user.stationId ? String(user.stationId._id || user.stationId) : '',
  station: user.stationId?.name || user.stationLegacyName || user.stationName || '',
  avatar: protectedMediaPath(user.avatarUrl),
  active: user.status === 'active',
  phone: user.phone || '',
  employeeId: user.employeeId || '',
  department: user.department || '',
  jobTitle: user.jobTitle || '',
  lastLoginAt: user.lastLoginAt || null
});

function requiredText(value, label, maxLength) {
  const text = String(value ?? '').trim();
  if (!text) throw new AppError(`${label} is required.`, 422, 'VALIDATION_ERROR');
  if (text.length > maxLength) throw new AppError(`${label} cannot exceed ${maxLength} characters.`, 422, 'VALIDATION_ERROR');
  return text;
}

function optionalText(value, label, maxLength) {
  if (value === undefined || value === null) return undefined;
  const text = String(value).trim();
  if (text.length > maxLength) throw new AppError(`${label} cannot exceed ${maxLength} characters.`, 422, 'VALIDATION_ERROR');
  return text;
}

function roleKeyFrom(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!key) throw new AppError('Role name must contain at least one English letter or number.', 422, 'INVALID_ROLE_KEY');
  return key;
}

function roleLookup(value) {
  const token = String(value || '').trim();
  if (!token) return { _id: null };
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const alternatives = [{ key: token.toLowerCase() }, { name: new RegExp(`^${escaped}$`, 'i') }];
  if (/^[a-f\d]{24}$/i.test(token)) alternatives.unshift({ _id: token });
  return { $or: alternatives };
}

async function findActiveRole(value, fieldLabel = 'Selected role') {
  const role = await Role.findOne(roleLookup(value));
  if (!role || !role.active) throw new AppError(`${fieldLabel} does not exist or is inactive.`, 422, 'ROLE_NOT_FOUND');
  return role;
}

async function resolveRoleModules(modules) {
  if (!Array.isArray(modules)) throw new AppError('Role modules must be an array of permission module keys.', 422, 'VALIDATION_ERROR');
  const requested = [...new Set(modules.map((item) => String(item).trim()).filter(Boolean))];
  const permissions = requested.length
    ? await Permission.find({ key: { $in: requested }, active: true }).select('key superAdminOnly').lean()
    : [];
  const permissionMap = new Map(permissions.map((permission) => [permission.key, permission]));
  const unknown = requested.filter((key) => !permissionMap.has(key));
  if (unknown.length) throw new AppError('One or more selected modules are unavailable.', 422, 'UNKNOWN_PERMISSION_MODULE', { modules: unknown });
  const restricted = permissions.filter((permission) => permission.superAdminOnly).map((permission) => permission.key);
  if (restricted.length) throw new AppError('The selected role includes a Super Admin-only module.', 422, 'RESTRICTED_PERMISSION_MODULE', { modules: restricted });
  return { requested, permissions };
}

export async function listUserOptions(_req, res) {
  const stations = await Station.find({ status: 'Active' }).sort({ name: 1 }).select('name').lean();
  res.json({ success: true, data: stations.map((station) => ({ id: String(station._id), name: station.name })) });
}

export async function listUsers(_req, res) {
  const users = await User.find().populate('stationId', 'name').sort({ createdAt: -1 }).limit(5000);
  const roles = await Role.find().select('name key').lean();
  const roleMap = new Map(roles.map((role) => [String(role._id), role]));
  res.json({ success: true, data: users.map((user) => userDto(user, roleMap.get(String(user.roleId)))) });
}

function isOperatorRole(role) {
  const key = String(role?.key || '').toLowerCase();
  const name = String(role?.name || '').toLowerCase();
  return key.includes('operator') || name.includes('operator');
}

async function resolveStationIds(stationValue) {
  const stationId = await resolveStationId(stationValue);
  return stationId ? [stationId] : [];
}

async function syncOperatorForUser(user, role) {
  const operator = await Operator.findOne({ userId: user._id });
  const shouldBeOperator = user.status === 'active' && (isOperatorRole(role) || Boolean(user.stationId));

  if (!shouldBeOperator) {
    if (operator) {
      operator.status = 'Inactive';
      operator.stationIds = [];
      await operator.save();
      await Station.updateMany(
        { operatorIds: operator._id },
        { $pull: { operatorIds: operator._id } }
      );
    }
    return;
  }

  const stationIds = await resolveStationIds(user.stationId);
  const payload = {
    userId: user._id,
    roleId: role?._id || null,
    name: user.name,
    employeeCode: user.employeeId,
    role: role.name || 'Station Operator',
    phone: user.phone || '',
    email: user.email || '',
    stationIds,
    status: user.status === 'active' ? 'Active' : 'Inactive'
  };

  let savedOperator;
  if (operator) {
    Object.assign(operator, payload);
    savedOperator = await operator.save();
  } else {
    savedOperator = await Operator.create(payload);
  }

  // Keep the reverse relationship synchronized as well. A station stores
  // Operator ObjectIds, never display names.
  await Station.updateMany(
    { operatorIds: savedOperator._id },
    { $pull: { operatorIds: savedOperator._id } }
  );

  if (stationIds.length) {
    await Station.updateMany(
      { _id: { $in: stationIds } },
      { $addToSet: { operatorIds: savedOperator._id } }
    );
  }
}

function employeePrefixForRole(role) {
  const name = String(role?.name || role?.key || '').trim().toUpperCase();
  if (/(ADMIN|ADMINISTRATOR)/.test(name)) return 'ADM';
  if (/(MANAGER|MANAGEMENT)/.test(name)) return 'MNG';
  if (/(EXECUTIVE|EXE)/.test(name)) return 'EXC';
  if (/(SUPERVISOR)/.test(name)) return 'SUP';
  if (/(OPERATOR)/.test(name)) return 'OPR';
  if (/(QUALITY|QA)/.test(name)) return 'QTY';
  if (/(PACKING|PACK)/.test(name)) return 'PCK';
  if (/(PRODUCTION|PROD)/.test(name)) return 'PRD';

  const initials = name
    .split(/[^A-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 3);
  return initials.padEnd(3, 'USR');
}

export async function createUser(req, res) {
  const body = req.body || {};
  const name = requiredText(body.name, 'Name', 150);
  const email = requiredText(body.email, 'Email', 254).toLowerCase();
  const password = String(body.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Enter a valid email address.', 422, 'VALIDATION_ERROR');
  if (password.length < 8) throw new AppError('Password must be at least 8 characters.', 422, 'WEAK_PASSWORD');

  const role = await findActiveRole(body.roleId || body.role);
  if (role.key === 'superadmin') throw new AppError('Super Admin accounts are provisioned separately and cannot be assigned from this form.', 403, 'SUPER_ADMIN_ASSIGNMENT_BLOCKED');

  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    roleId: role._id,
    roleKey: role.key,
    stationId: (body.station ?? body.stationId) ? await resolveStationId(body.station ?? body.stationId, { required: true }) : null,
    avatarUrl: protectedMediaPath(optionalText(body.avatar ?? body.avatarUrl, 'Avatar URL', 1000) || ''),
    phone: optionalText(body.phone, 'Phone', 40) || '',
    employeeId: await nextPrefixedCode({ sequenceKey: `employee:${employeePrefixForRole(role)}`, prefix: `PENG-${employeePrefixForRole(role)}`, model: User, field: 'employeeId', width: 3 }),
    department: optionalText(body.department, 'Department', 120) || '',
    jobTitle: optionalText(body.jobTitle, 'Job title', 120) || '',
    status: body.active === false ? 'inactive' : 'active',
    createdBy: req.user.id
  });

  await syncOperatorForUser(user, role);
  await user.populate('stationId', 'name');

  await writeAudit(req, { action: 'user.created', module: 'user-management', title: 'User created', entityType: 'user', entityId: user._id, entityName: user.name });
  emitResourceChange({ resource: 'users', module: 'user-management', action: 'created', entityId: user._id, actorId: req.user.id });
  res.status(201).json({ success: true, data: userDto(user, role) });
}

export async function updateUser(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  const body = req.body || {};
  const currentRole = await Role.findById(user.roleId).select('key');
  const isSuperAdminUser = currentRole?.key === 'superadmin';

  if (body.name !== undefined) user.name = requiredText(body.name, 'Name', 150);
  if (body.email !== undefined) {
    const email = requiredText(body.email, 'Email', 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Enter a valid email address.', 422, 'VALIDATION_ERROR');
    user.email = email;
  }
  if (body.phone !== undefined) user.phone = optionalText(body.phone, 'Phone', 40);
  if (body.employeeId !== undefined) user.employeeId = optionalText(body.employeeId, 'Employee ID', 80);
  if (body.department !== undefined) user.department = optionalText(body.department, 'Department', 120);
  if (body.jobTitle !== undefined) user.jobTitle = optionalText(body.jobTitle, 'Job title', 120);
  if (body.station !== undefined || body.stationId !== undefined) user.stationId = (body.station ?? body.stationId) ? await resolveStationId(body.station ?? body.stationId, { required: true }) : null;
  if (body.station !== undefined || body.stationId !== undefined) user.stationLegacyName = '';
  if (body.avatar !== undefined || body.avatarUrl !== undefined) user.avatarUrl = protectedMediaPath(optionalText(body.avatar ?? body.avatarUrl, 'Avatar URL', 1000) || '');

  if (body.active !== undefined) {
    if (isSuperAdminUser && body.active === false) throw new AppError('A Super Admin account cannot be deactivated from user management.', 409, 'SUPER_ADMIN_PROTECTED');
    user.status = body.active ? 'active' : 'inactive';
  }

  if (body.role !== undefined || body.roleId !== undefined) {
    const role = await findActiveRole(body.roleId || body.role);
    if (role.key === 'superadmin' && !isSuperAdminUser) throw new AppError('A Super Admin role cannot be assigned from this form.', 403, 'SUPER_ADMIN_ASSIGNMENT_BLOCKED');
    if (isSuperAdminUser && role.key !== 'superadmin') throw new AppError('A Super Admin account cannot be demoted from user management.', 409, 'SUPER_ADMIN_PROTECTED');
    user.roleId = role._id;
    user.roleKey = role.key;
  }

  if (body.password) {
    if (String(body.password).length < 8) throw new AppError('Password must be at least 8 characters.', 422, 'WEAK_PASSWORD');
    user.passwordHash = await bcrypt.hash(String(body.password), 12);
    user.passwordChangedAt = new Date();
    await RefreshSession.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }

  await user.save();
  const role = await Role.findById(user.roleId);
  await syncOperatorForUser(user, role);
  await user.populate('stationId', 'name');
  await writeAudit(req, { action: 'user.updated', module: 'user-management', title: 'User updated', entityType: 'user', entityId: user._id, entityName: user.name });
  emitResourceChange({ resource: 'users', module: 'user-management', action: 'updated', entityId: user._id, actorId: req.user.id });
  res.json({ success: true, data: userDto(user, role) });
}

export async function deleteUser(req, res) {
  if (String(req.params.id) === req.user.id) throw new AppError('You cannot deactivate your own signed-in account.', 409, 'SELF_DELETE_BLOCKED');
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  const assignedRole = await Role.findById(user.roleId).select('key');
  if (assignedRole?.key === 'superadmin') throw new AppError('Super Admin accounts are protected and cannot be deactivated from user management.', 409, 'SUPER_ADMIN_PROTECTED');

  user.status = 'inactive';
  await user.save();
  const operatorRole = await Role.findById(user.roleId);
  await syncOperatorForUser(user, operatorRole);
  await RefreshSession.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await writeAudit(req, { action: 'user.deactivated', module: 'user-management', title: 'User deactivated', entityType: 'user', entityId: user._id, entityName: user.name });
  emitResourceChange({ resource: 'users', module: 'user-management', action: 'deactivated', entityId: user._id, actorId: req.user.id });
  res.json({ success: true, data: { id: String(user._id), active: false } });
}

export async function listRoles(_req, res) {
  const roles = await Role.find({ active: true }).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, data: roles.map(roleDto) });
}

async function setRolePermissions(role, modules) {
  if (role.systemRole || role.key === 'superadmin') {
    throw new AppError('The built-in Super Admin role cannot be edited.', 409, 'SYSTEM_ROLE_LOCKED');
  }

  const { requested, permissions } = await resolveRoleModules(modules);
  role.modules = requested;
  await role.save();

  for (const permission of permissions) {
    await RolePermission.findOneAndUpdate(
      { roleId: role._id, permissionId: permission._id },
      {
        $set: { active: true, actions: DEFAULT_ROLE_ACTIONS },
        $setOnInsert: { roleId: role._id, permissionId: permission._id }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  const selectedPermissionIds = permissions.map((permission) => permission._id);
  await RolePermission.updateMany(
    { roleId: role._id, permissionId: { $nin: selectedPermissionIds } },
    { $set: { active: false } }
  );
}

export async function createRole(req, res) {
  const body = req.body || {};
  const name = requiredText(body.name, 'Role name', 120);
  const description = optionalText(body.description, 'Role description', 500) || '';
  const key = roleKeyFrom(body.key || name);
  if (key === 'superadmin') throw new AppError('The Super Admin key is reserved.', 409, 'SYSTEM_ROLE_PROTECTED');
  if (await Role.exists({ key })) throw new AppError('A role with this name already exists.', 409, 'DUPLICATE_ROLE');

  // Validate before inserting the role so invalid module keys cannot leave an
  // incomplete role record behind.
  const { requested } = await resolveRoleModules(body.modules ?? []);
  const code = await nextPrefixedCode({ sequenceKey: 'role-code', prefix: 'ROLE', model: Role, field: 'code', width: 3 });
  const role = await Role.create({ code, key, name, description, modules: [], systemRole: false, active: true, sortOrder: 100 });
  await setRolePermissions(role, requested);

  await writeAudit(req, { action: 'role.created', module: 'user-management', title: 'Role created', entityType: 'role', entityId: role._id, entityName: role.name });
  emitResourceChange({ resource: 'roles', module: 'user-management', action: 'created', entityId: role._id, actorId: req.user.id });
  res.status(201).json({ success: true, data: roleDto(role) });
}

export async function updateRole(req, res) {
  const role = await Role.findById(req.params.id);
  if (!role) throw new AppError('Role not found.', 404, 'ROLE_NOT_FOUND');
  if (role.systemRole || role.key === 'superadmin') throw new AppError('The built-in Super Admin role cannot be edited.', 409, 'SYSTEM_ROLE_LOCKED');

  const body = req.body || {};
  if (body.name !== undefined) role.name = requiredText(body.name, 'Role name', 120);
  if (body.description !== undefined) role.description = optionalText(body.description, 'Role description', 500) || '';
  if (body.active !== undefined) role.active = Boolean(body.active);

  if (body.modules !== undefined) {
    const { requested } = await resolveRoleModules(body.modules);
    await setRolePermissions(role, requested);
  } else {
    await role.save();
  }

  await writeAudit(req, { action: 'role.updated', module: 'user-management', title: 'Role updated', entityType: 'role', entityId: role._id, entityName: role.name });
  emitResourceChange({ resource: 'roles', module: 'user-management', action: 'updated', entityId: role._id, actorId: req.user.id });
  res.json({ success: true, data: roleDto(role) });
}

export async function deleteRole(req, res) {
  const role = await Role.findById(req.params.id);
  if (!role) throw new AppError('Role not found.', 404, 'ROLE_NOT_FOUND');
  if (role.systemRole || role.key === 'superadmin') throw new AppError('System roles cannot be deleted.', 409, 'SYSTEM_ROLE_PROTECTED');
  if (await User.exists({ roleId: role._id })) throw new AppError('This role is assigned to users. Reassign those users before deleting it.', 409, 'ROLE_IN_USE');

  await RolePermission.deleteMany({ roleId: role._id });
  await role.deleteOne();
  await writeAudit(req, { action: 'role.deleted', module: 'user-management', title: 'Role deleted', entityType: 'role', entityId: role._id, entityName: role.name });
  emitResourceChange({ resource: 'roles', module: 'user-management', action: 'deleted', entityId: role._id, actorId: req.user.id });
  res.json({ success: true, data: { id: String(role._id) } });
}

export async function listPermissions(_req, res) {
  const permissions = await Permission.find({ active: true }).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, data: permissions.map((permission) => permission.toJSON()) });
}
