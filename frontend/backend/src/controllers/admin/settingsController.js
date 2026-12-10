import Setting from '../../models/Setting.js';
import User from '../../models/User.js';
import Role from '../../models/Role.js';
import Permission from '../../models/Permission.js';
import RolePermission from '../../models/RolePermission.js';
import AppError from '../../utils/AppError.js';
import env from '../../config/env.js';
import { writeAudit } from '../../services/audit/auditService.js';
import { emitResourceChange } from '../../services/realtime/realtimeService.js';
import { protectedMediaPath } from '../../utils/media.js';


const DEFAULT_PREFERENCES = {
  timezone: 'Asia/Kolkata', dateFormat: 'DD/MM/YYYY', pageSize: 10, landingPage: '',
  autoRefresh: true, refreshInterval: 60, defaultWorkStatus: 'Assigned', qrSound: true
};
const DEFAULT_NOTIFICATIONS = {
  email: false, inApp: true, rework: true, quality: true, station: true, purchaseOrders: false, announcements: true
};

const settingKey = (userId, key) => `${key}:${String(userId)}`;

async function accessibleModules(userId) {
  const user = await User.findById(userId).select('roleId').lean();
  if (!user) return [];
  const role = await Role.findById(user.roleId).select('key').lean();
  if (role?.key === 'superadmin') {
    return Permission.find({ active: true }).sort({ sortOrder: 1, name: 1 }).select('key name sortOrder superAdminOnly').lean();
  }
  const assignments = await RolePermission.find({ roleId: user.roleId, active: true })
    .populate({ path: 'permissionId', match: { active: true }, select: 'key name sortOrder superAdminOnly' })
    .lean();
  return assignments
    .map((item) => item.permissionId)
    .filter((permission) => permission && permission.superAdminOnly !== true)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

async function normalizeLandingPage(userId, requestedLandingPage) {
  const modules = await accessibleModules(userId);
  const keys = new Set(modules.map((item) => item.key));
  if (requestedLandingPage && keys.has(String(requestedLandingPage))) return String(requestedLandingPage);
  return modules[0]?.key || '';
}

export async function getSettings(req, res) {
  const [user, prefs, notifications] = await Promise.all([
    User.findById(req.user.id), 
    Setting.findOne({ key: settingKey(req.user.id, 'preferences') }),
    Setting.findOne({ key: settingKey(req.user.id, 'notifications') })
  ]);
  const role = user ? await Role.findById(user.roleId).select('name key') : null;
  const landingPage = await normalizeLandingPage(req.user.id, prefs?.value?.landingPage);

  const data = {
    profile: user ? {
      id: String(user._id), name: user.name, email: user.email, phone: user.phone,
      department: user.department, jobTitle: user.jobTitle, employeeId: user.employeeId,
      avatarUrl: protectedMediaPath(user.avatarUrl), role: role?.name || ''
    } : null,
    preferences: { ...DEFAULT_PREFERENCES, ...(prefs?.value || {}), landingPage },
    notifications: { ...DEFAULT_NOTIFICATIONS, ...(notifications?.value || {}) }
  };

  if (role?.key === 'superadmin') {
    const api = await Setting.findOne({ key: settingKey(req.user.id, 'api') });
    data.api = {
      environment: process.env.NODE_ENV || 'development',
      version: 'v1',
      timeout: 30000,
      baseUrl: env.app.apiUrl,
      ...(api?.value || {}),
      health: 'managed-by-server'
    };
  }

  res.json({ success: true, data });
}

export async function updateSettings(req, res) {
  const { profile, preferences, notifications } = req.body || {};

  if (profile) {
    const user = await User.findById(req.user.id);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    for (const key of ['name', 'phone', 'department', 'jobTitle', 'avatarUrl']) {
      if (profile[key] !== undefined) {
        user[key] = key === 'avatarUrl' ? protectedMediaPath(profile[key]) : profile[key];
      }
    }
    await user.save();
  }

  if (preferences) {
    const requestedTimezone = String(preferences.timezone || DEFAULT_PREFERENCES.timezone);
    try { new Intl.DateTimeFormat('en-IN', { timeZone: requestedTimezone }).format(new Date()); }
    catch { throw new AppError('Invalid timezone preference.', 422, 'INVALID_TIMEZONE'); }

    const requestedDateFormat = String(preferences.dateFormat || DEFAULT_PREFERENCES.dateFormat);
    if (!['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].includes(requestedDateFormat)) {
      throw new AppError('Invalid date format preference.', 422, 'INVALID_DATE_FORMAT');
    }

    const requestedPageSize = Number(preferences.pageSize || DEFAULT_PREFERENCES.pageSize);
    if (![10, 25, 50, 100].includes(requestedPageSize)) {
      throw new AppError('Table page size must be 10, 25, 50 or 100.', 422, 'INVALID_PAGE_SIZE');
    }

    const value = {
      ...preferences,
      timezone: requestedTimezone,
      dateFormat: requestedDateFormat,
      pageSize: requestedPageSize,
      landingPage: await normalizeLandingPage(req.user.id, preferences.landingPage)
    };
    await Setting.findOneAndUpdate(
      { key: settingKey(req.user.id, 'preferences') },
      { $set: { value, updatedBy: req.user.id } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  if (notifications) {
    await Setting.findOneAndUpdate(
      { key: settingKey(req.user.id, 'notifications') },
      { $set: { value: notifications, updatedBy: req.user.id } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  await writeAudit(req, { action: 'settings.updated', module: 'settings', title: 'User settings updated' });
  emitResourceChange({ resource: 'settings', module: 'settings', action: 'updated', actorId: req.user.id });
  return getSettings(req, res);
}

export async function updateApiSettings(req, res) {
  const role = await Role.findById(req.user.roleId).select('key').lean();
  if (role?.key !== 'superadmin') throw new AppError('API configuration is restricted to Super Admin.', 403, 'SUPER_ADMIN_REQUIRED');

  const allowed = ['environment', 'version', 'timeout', 'baseUrl'];
  const value = Object.fromEntries(
    allowed.filter((key) => req.body?.[key] !== undefined).map((key) => [key, req.body[key]])
  );
  await Setting.findOneAndUpdate(
    { key: settingKey(req.user.id, 'api') },
    { $set: { value, updatedBy: req.user.id } },
    { upsert: true, new: true }
  );
  await writeAudit(req, { action: 'settings.api_updated', module: 'settings', title: 'API display settings updated' });
  res.json({ success: true, data: value });
}

export async function updateProfileAvatar(req, res) {
  if (!req.file) throw new AppError('Choose a profile image to upload.', 422, 'FILE_REQUIRED');
  const user = await User.findById(req.user.id);
  if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

  user.avatarUrl = protectedMediaPath(req.uploadFolder ? `/uploads/${req.uploadFolder}/${req.file.filename}` : req.file.filename);
  await user.save();

  await writeAudit(req, {
    action: 'settings.avatar_updated', module: 'settings', title: 'Profile photo updated',
    entityType: 'user', entityId: user._id, entityName: user.name
  });
  emitResourceChange({ resource: 'profile', module: 'settings', action: 'updated', entityId: user._id, actorId: req.user.id });
  res.json({ success: true, data: { avatarUrl: user.avatarUrl } });
}
