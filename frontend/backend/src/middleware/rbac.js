import RolePermission from '../models/RolePermission.js';
import Permission from '../models/Permission.js';
import AppError from '../utils/AppError.js';
import { ACTIONS } from '../constants/permissions.js';

async function hasPermission(roleId, moduleKey, action) {
  if (!ACTIONS.includes(action)) {
    throw new AppError(`Unsupported permission action: ${action}.`, 500, 'INVALID_PERMISSION_ACTION');
  }

  const permission = await Permission.findOne({ key: moduleKey, active: true }).select('_id').lean();
  if (!permission) {
    throw new AppError('Permission module is not configured or is inactive.', 403, 'PERMISSION_NOT_CONFIGURED', { module: moduleKey });
  }

  const assignment = await RolePermission.findOne({
    roleId,
    permissionId: permission._id,
    active: true
  }).select('actions').lean();

  return assignment?.actions?.[action] === true || assignment?.actions?.manage === true;
}

export function requirePermission(moduleKey, action = 'view') {
  return async (req, _res, next) => {
    try {
      if (!req.user) throw new AppError('Authentication required.', 401, 'AUTHENTICATION_REQUIRED');
      if (!(await hasPermission(req.user.roleId, moduleKey, action))) {
        throw new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN', { module: moduleKey, action });
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireAnyPermission(moduleKey, actions = []) {
  return async (req, _res, next) => {
    try {
      if (!req.user) throw new AppError('Authentication required.', 401, 'AUTHENTICATION_REQUIRED');
      if (!Array.isArray(actions) || actions.length === 0) {
        throw new AppError('At least one permission action must be configured.', 500, 'INVALID_PERMISSION_ACTION');
      }
      const allowed = await Promise.all(actions.map((action) => hasPermission(req.user.roleId, moduleKey, action)));
      if (!allowed.some(Boolean)) {
        throw new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN', { module: moduleKey, actions });
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireSuperAdmin(req, _res, next) {
  if (!req.user) return next(new AppError('Authentication required.', 401, 'AUTHENTICATION_REQUIRED'));
  if (req.user.roleKey !== 'superadmin') {
    return next(new AppError('Only Super Admin can manage roles and the permission catalogue.', 403, 'SUPER_ADMIN_REQUIRED'));
  }
  return next();
}
