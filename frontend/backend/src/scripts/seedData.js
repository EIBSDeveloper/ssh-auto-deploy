import { pathToFileURL } from 'node:url';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import User from '../models/User.js';
import Role from '../models/Role.js';
import Permission from '../models/Permission.js';
import RolePermission from '../models/RolePermission.js';
import Station from '../models/Station.js';
import DefectCategory from '../models/DefectCategory.js';
import Defect from '../models/Defect.js';
import QAChecklistItem from '../models/QAChecklistItem.js';
import { ACTIONS, SUPER_ADMIN_ACTIONS } from '../constants/permissions.js';
import { SIDEBAR_MODULES, SIDEBAR_MODULE_KEYS } from '../config/sidebarModules.js';
import logger from '../utils/logger.js';
import BootstrapState from '../models/BootstrapState.js';
import { nextPrefixedCode } from '../services/sequence/sequenceService.js';

/*
 * Idempotent seed policy:
 * 1. Permission modules are read from the same shared JSON manifest used by
 *    the frontend sidebar.
 * 2. Only the protected Super Admin role is created by the seed.
 * 3. Every other role is created and managed by Super Admin at runtime.
 * 4. Existing legacy staff roles are retained as user-managed roles so that
 *    existing users are never orphaned during an upgrade.
 * 5. No sample employee/operator accounts are inserted into production.
 */

const STATIONS = [
  { code: 'ST-STITCH-01', name: 'Stitching Repair Station Alpha', type: 'Stitching Station', category: 'Stitching', location: 'Floor 2, Zone B', factory: 'Factory A', capacity: 30 },
  { code: 'ST-STAIN-02', name: 'Stain Removal & Wash Station', type: 'Stain Removal Station', category: 'Stain Removal', location: 'Floor 1, Zone A', factory: 'Factory A', capacity: 24 },
  { code: 'ST-FABRIC-03', name: 'Fabric & Darning Station', type: 'Fabric Repair Station', category: 'Fabric Repair', location: 'Floor 2, Zone C', factory: 'Factory A', capacity: 20 },
  { code: 'ST-MEAS-04', name: 'Measurement & Alteration Station', type: 'Measurement Correction Station', category: 'Measurement', location: 'Floor 3, Zone A', factory: 'Factory A', capacity: 18 },
  { code: 'ST-FINISH-05', name: 'Final Finishing & Buttoning', type: 'Finishing Station', category: 'Finishing', location: 'Floor 3, Zone B', factory: 'Factory A', capacity: 35 },
  { code: 'ST-STITCH-02', name: 'Stitching Repair Station Beta', type: 'Stitching Station', category: 'Stitching', location: 'Floor 2, Zone D', factory: 'Factory A', capacity: 25 }
];

const CATEGORIES = [
  { code: 'CAT-STITCH', name: 'Stitching Defect', description: 'Skipped stitches, broken threads, uneven hems, and tension issues.', severity: 'Major' },
  { code: 'CAT-STAIN', name: 'Stain', description: 'Oil spots, dye marks, water stains, and chemical residues.', severity: 'Minor' },
  { code: 'CAT-FABRIC', name: 'Fabric Damage', description: 'Snags, pulls, yarn defects, and weaving flaws.', severity: 'Critical' },
  { code: 'CAT-TEAR', name: 'Tear or Hole', description: 'Accidental cuts, needle punctures, and fabric tears.', severity: 'Critical' },
  { code: 'CAT-COLOR', name: 'Color Defect', description: 'Shade variation, dye bleeding, and fading.', severity: 'Major' },
  { code: 'CAT-MEAS', name: 'Measurement Issue', description: 'Size tolerance deviations and measurement mismatch.', severity: 'Major' },
  { code: 'CAT-ACCESSORY', name: 'Missing Button/Accessory', description: 'Missing, loose, or incorrectly attached accessories.', severity: 'Minor' }
];

const DEFECTS = [
  { code: 'DEF-ST-001', name: 'Skip Stitch on Collar', categoryCode: 'CAT-STITCH', severity: 'Major', reworkMinutes: 15, description: 'Missing stitch lock on collar band or collar point.' },
  { code: 'DEF-TR-002', name: 'Needle Drop Hole', categoryCode: 'CAT-TEAR', severity: 'Critical', reworkMinutes: 25, description: 'Hole caused by needle strike during sewing.' },
  { code: 'DEF-STN-003', name: 'Machine Oil Spot', categoryCode: 'CAT-STAIN', severity: 'Minor', reworkMinutes: 10, description: 'Lubricant oil droplet on cuff, pocket, or placket.' },
  { code: 'DEF-ME-004', name: 'Sleeve Length Deviation', categoryCode: 'CAT-MEAS', severity: 'Major', reworkMinutes: 30, description: 'Sleeve length exceeds the permitted tolerance.' },
  { code: 'DEF-AC-005', name: 'Missing Waist Button', categoryCode: 'CAT-ACCESSORY', severity: 'Minor', reworkMinutes: 8, description: 'Button is missing or not secured on waistband.' },
  { code: 'DEF-FB-006', name: 'Fabric Yarn Snag', categoryCode: 'CAT-FABRIC', severity: 'Major', reworkMinutes: 20, description: 'Pulled yarn fiber on front or back body panel.' }
];

const BOOTSTRAP_SEED_KEY = 'penguin-rms-authorization-bootstrap';
const BOOTSTRAP_SEED_VERSION = 2;
const BOOTSTRAP_SEED_LEASE_MS = 10 * 60 * 1000;

function isAutomaticSeedEnabled() {
  return env.seeding.auto;
}

function validateBootstrapConfiguration() {
  const { adminEmail, adminPassword } = env.bootstrap;

  if (adminEmail && !adminPassword) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD is required when BOOTSTRAP_ADMIN_EMAIL is configured.');
  }

  if (adminPassword && adminPassword.length < 4) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must contain at least 4 characters.');
  }

  if (env.app.isProduction && !adminEmail && !adminPassword) {
    // Existing Super Admin accounts are allowed to continue running without
    // bootstrap credentials. The user seed below performs the actual check.
    return;
  }
}

const QA_CHECKLIST = [
  { code: 'CHK-01', title: 'Stitching uniformity', category: 'Stitching & Seams', active: true, required: true, sortOrder: 10 },
  { code: 'CHK-02', title: 'Seam and stitch quality', category: 'Stitching & Seams', active: true, required: true, sortOrder: 20 },
  { code: 'CHK-03', title: 'Stain removal', category: 'Fabric Appearance', active: true, required: true, sortOrder: 30 },
  { code: 'CHK-04', title: 'Fabric reinforcement / darning', category: 'Fabric Integrity', active: true, required: true, sortOrder: 40 },
  { code: 'CHK-05', title: 'Measurements within tolerance', category: 'Measurements', active: true, required: true, sortOrder: 50 },
  { code: 'CHK-06', title: 'Accessories and trims', category: 'Accessories & Trims', active: true, required: true, sortOrder: 60 },
  { code: 'CHK-07', title: 'Final finishing', category: 'Finishing', active: true, required: true, sortOrder: 70 },
  { code: 'CHK-08', title: 'Other agreed inspection items', category: 'Additional Checks', active: true, required: false, sortOrder: 80 }
];

async function seedPermissions() {
  const permissionMap = new Map();

  for (const definition of SIDEBAR_MODULES) {
    const permission = await Permission.findOneAndUpdate(
      { key: definition.key },
      {
        $set: {
          name: definition.name,
          description: definition.description,
          category: definition.category,
          section: definition.section,
          actions: ACTIONS,
          superAdminOnly: definition.superAdminOnly,
          active: true,
          system: true,
          sortOrder: definition.sortOrder
        },
        $setOnInsert: { key: definition.key }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    permissionMap.set(permission.key, permission);
  }

  // Permissions removed from the actual sidebar remain in the database for
  // audit/history references, but are no longer selectable or authorizable.
  const stalePermissions = await Permission.find({ key: { $nin: SIDEBAR_MODULE_KEYS }, active: true }).select('_id key').lean();
  if (stalePermissions.length) {
    const staleIds = stalePermissions.map((permission) => permission._id);
    await Permission.updateMany({ _id: { $in: staleIds } }, { $set: { active: false } });
    await RolePermission.updateMany({ permissionId: { $in: staleIds } }, { $set: { active: false } });
    logger.info({ count: stalePermissions.length, keys: stalePermissions.map((permission) => permission.key) }, 'Deprecated sidebar permissions disabled');
  }

  return permissionMap;
}

async function seedSuperAdminRole(permissionMap) {
  const modules = [...permissionMap.keys()];
  const role = await Role.findOneAndUpdate(
    { key: 'superadmin' },
    {
      $set: {
        name: 'Super Admin',
        description: 'Protected administrator role with full access to all active sidebar modules.',
        modules,
        systemRole: true,
        active: true,
        sortOrder: 1
      },
      $setOnInsert: { key: 'superadmin' }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );

  if (!role.code) {
    role.code = await nextPrefixedCode({ sequenceKey: 'role-code', prefix: 'ROLE', model: Role, field: 'code', width: 3 });
    await role.save();
  }

  const legacyRolesWithoutCodes = await Role.find({ key: { $ne: 'superadmin' }, $or: [{ code: { $exists: false } }, { code: '' }] });
  for (const existingRole of legacyRolesWithoutCodes) {
    existingRole.code = await nextPrefixedCode({ sequenceKey: 'role-code', prefix: 'ROLE', model: Role, field: 'code', width: 3 });
    await existingRole.save();
  }

  for (const permission of permissionMap.values()) {
    await RolePermission.findOneAndUpdate(
      { roleId: role._id, permissionId: permission._id },
      {
        $set: { active: true, actions: SUPER_ADMIN_ACTIONS },
        $setOnInsert: { roleId: role._id, permissionId: permission._id }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  }

  // A prior release seeded several fixed staff roles. Preserve their existing
  // user assignments, but convert them to normal custom roles going forward.
  await Role.updateMany({ key: { $ne: 'superadmin' }, systemRole: true }, { $set: { systemRole: false } });

  const restrictedPermissionIds = [...permissionMap.values()]
    .filter((permission) => permission.superAdminOnly)
    .map((permission) => permission._id);

  const roles = await Role.find({ key: { $ne: 'superadmin' } });
  for (const existingRole of roles) {
    const validModules = (existingRole.modules || []).filter((key) => {
      const permission = permissionMap.get(key);
      return permission && !permission.superAdminOnly;
    });
    if (validModules.length !== (existingRole.modules || []).length) {
      existingRole.modules = validModules;
      await existingRole.save();
    }
  }

  // A module marked Super Admin-only must not remain available through an
  // assignment created by an older release, even when the legacy role is kept.
  if (restrictedPermissionIds.length) {
    await RolePermission.updateMany(
      { roleId: { $ne: role._id }, permissionId: { $in: restrictedPermissionIds }, active: true },
      { $set: { active: false } }
    );
  }

  return role;
}

async function seedMasterData() {
  for (const item of STATIONS) {
    const existing = await Station.findOne({ name: item.name }).select('_id code generated_code autoGeneratedCode').lean();
    if (existing) {
      const update = {};
      if (!existing.generated_code) {
        const generatedCode = await nextPrefixedCode({ sequenceKey: 'stations-generated-code', prefix: 'STN', model: Station, field: 'generated_code', width: 3 });
        update.generated_code = generatedCode;
      }
      if (Object.keys(update).length) await Station.updateOne({ _id: existing._id }, { $set: update, $unset: { autoGeneratedCode: '' } });
      else if (existing.autoGeneratedCode) await Station.updateOne({ _id: existing._id }, { $unset: { autoGeneratedCode: '' } });
      continue;
    }
    const generatedCode = await nextPrefixedCode({ sequenceKey: 'stations-generated-code', prefix: 'STN', model: Station, field: 'generated_code', width: 3 });
    await Station.create({ ...item, generated_code: generatedCode, status: 'Active', operatorIds: [] });
  }

  const categories = new Map();
  for (const item of CATEGORIES) {
    let row = await DefectCategory.findOne({ name: item.name }).select('_id code generated_code autoGeneratedCode').lean();
    if (!row) {
      const generatedCode = await nextPrefixedCode({ sequenceKey: 'categories-generated-code', prefix: 'CAT', model: DefectCategory, field: 'generated_code', width: 3 });
      row = await DefectCategory.create({ ...item, generated_code: generatedCode, status: 'Active' });
    } else if (!row.generated_code) {
      const generatedCode = await nextPrefixedCode({ sequenceKey: 'categories-generated-code', prefix: 'CAT', model: DefectCategory, field: 'generated_code', width: 3 });
      await DefectCategory.updateOne({ _id: row._id }, { $set: { generated_code: generatedCode }, $unset: { autoGeneratedCode: '' } });
      row = { ...row, generated_code: generatedCode };
    } else if (row.autoGeneratedCode) {
      await DefectCategory.updateOne({ _id: row._id }, { $unset: { autoGeneratedCode: '' } });
    }
    categories.set(item.code, row);
  }

  for (const item of DEFECTS) {
    const category = categories.get(item.categoryCode);
    if (!category) throw new Error(`Seed defect category ${item.categoryCode} is missing.`);
    let row = await Defect.findOne({ name: item.name }).select('_id code generated_code autoGeneratedCode').lean();
    if (!row) {
      const generatedCode = await nextPrefixedCode({ sequenceKey: 'defects-generated-code', prefix: 'DEF', model: Defect, field: 'generated_code', width: 3 });
      await Defect.create({
        code: item.code,
        generated_code: generatedCode,
        name: item.name,
        categoryId: category._id,
        categoryName: category.name,
        severity: item.severity,
        reworkMinutes: item.reworkMinutes,
        description: item.description,
        status: 'Active'
      });
    } else {
      const update = { categoryId: category._id, categoryName: category.name };
      if (!row.generated_code) {
        update.generated_code = await nextPrefixedCode({ sequenceKey: 'defects-generated-code', prefix: 'DEF', model: Defect, field: 'generated_code', width: 3 });
      }
      await Defect.updateOne({ _id: row._id }, { $set: update, $unset: { autoGeneratedCode: '' } });
    }
  }
}

async function seedQAChecklist() {
  for (const item of QA_CHECKLIST) {
    await QAChecklistItem.updateOne({ code: item.code }, { $setOnInsert: item }, { upsert: true });
  }
}

async function seedBootstrapAdmin(superAdminRole) {
  const { adminEmail, adminPassword, adminName, employeeId } = env.bootstrap;
  const existingSuperAdmin = await User.exists({ roleId: superAdminRole._id, status: 'active' });

  if (!adminEmail && !adminPassword) {
    if (env.app.isProduction && !existingSuperAdmin) {
      throw new Error('No active Super Admin exists. Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD before running the production seed.');
    }
    logger.warn('Super Admin role is seeded. No bootstrap user was created because bootstrap credentials were not supplied.');
    return;
  }

  if (!adminEmail || !adminPassword) {
    throw new Error('Set both BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD.');
  }

  const normalizedEmail = adminEmail.toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail }).select('_id roleId');
  if (existingUser) {
    if (String(existingUser.roleId) !== String(superAdminRole._id)) {
      throw new Error(`Bootstrap email ${normalizedEmail} already belongs to a non-Super Admin account. Use a different email.`);
    }
    // Existing bootstrap credentials are never used to reset an existing
    // password. This prevents an old/short bootstrap value in the environment
    // from breaking every subsequent server restart.
    logger.info({ email: normalizedEmail }, 'Bootstrap Super Admin account already exists; password was not reset by the seed.');
    return;
  }

  // Password strength is enforced only when the seed is actually creating the
  // bootstrap account. Existing accounts above do not need the old password
  // value to be revalidated on every restart.
  if (adminPassword.length < 4) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must contain at least 4 characters when creating the bootstrap Super Admin.');
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await User.create({
    name: adminName,
    email: normalizedEmail,
    employeeId,
    passwordHash,
    roleId: superAdminRole._id,
    roleKey: superAdminRole.key,
    status: 'active',
    mustChangePassword: false
  });
  logger.info({ email: normalizedEmail }, 'Bootstrap Super Admin account created');
}

async function claimBootstrapSeed() {
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + BOOTSTRAP_SEED_LEASE_MS);

  const existing = await BootstrapState.findById(BOOTSTRAP_SEED_KEY).lean();

  if (existing?.status === 'completed' && existing.version === BOOTSTRAP_SEED_VERSION) {
    return { shouldRun: false, state: existing };
  }

  try {
    const state = await BootstrapState.findOneAndUpdate(
      {
        _id: BOOTSTRAP_SEED_KEY,
        $or: [
          { status: { $exists: false } },
          { status: 'failed' },
          { status: 'running', lockUntil: { $lte: now } },
          { status: 'completed', version: { $ne: BOOTSTRAP_SEED_VERSION } }
        ]
      },
      {
        $set: {
          version: BOOTSTRAP_SEED_VERSION,
          status: 'running',
          startedAt: now,
          lockUntil: leaseUntil,
          lastError: null
        },
        $setOnInsert: { _id: BOOTSTRAP_SEED_KEY }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (!state) {
      return {
        shouldRun: false,
        state: await BootstrapState.findById(BOOTSTRAP_SEED_KEY).lean()
      };
    }

    return { shouldRun: true, state };
  } catch (error) {
    if (error?.code !== 11000) throw error;

    return {
      shouldRun: false,
      state: await BootstrapState.findById(BOOTSTRAP_SEED_KEY).lean()
    };
  }
}

async function markBootstrapSeedCompleted() {
  await BootstrapState.updateOne(
    { _id: BOOTSTRAP_SEED_KEY },
    {
      $set: {
        version: BOOTSTRAP_SEED_VERSION,
        status: 'completed',
        completedAt: new Date(),
        lockUntil: null,
        lastError: null
      }
    }
  );
}

async function markBootstrapSeedFailed(error) {
  await BootstrapState.updateOne(
    { _id: BOOTSTRAP_SEED_KEY },
    {
      $set: {
        status: 'failed',
        lockUntil: null,
        lastError: error instanceof Error ? error.message.slice(0, 2000) : String(error).slice(0, 2000)
      }
    }
  );
}

export async function runSeed({ startup = false } = {}) {
  if (startup && !isAutomaticSeedEnabled()) {
    logger.info('Automatic startup seeding is disabled by AUTO_SEED_ENABLED=false.');
    return { status: 'disabled' };
  }

  logger.info(`[SEED] Checking Penguin RMS bootstrap seed version ${BOOTSTRAP_SEED_VERSION}...`);

  const claim = await claimBootstrapSeed();

  if (!claim.shouldRun) {
    logger.info(`[SEED] Bootstrap seed already completed for version ${BOOTSTRAP_SEED_VERSION}; skipping.`);
    return { status: 'skipped', state: claim.state };
  }

  try {
    // Validate bootstrap credentials only when this version is actually going
    // to execute. A normal restart must not fail because bootstrap values
    // were removed after the first successful setup.
    validateBootstrapConfiguration();

    logger.info('[SEED] Running first-time Penguin RMS authorization/application bootstrap...');

    const permissionMap = await seedPermissions();
    logger.info(`[SEED] Permissions ready: ${permissionMap.size}`);

    const superAdminRole = await seedSuperAdminRole(permissionMap);
    logger.info('[SEED] Super Admin role and permissions ready.');

    await seedMasterData();
    await seedQAChecklist();
    logger.info('[SEED] Application master data ready.');

    await seedBootstrapAdmin(superAdminRole);
    logger.info('[SEED] Bootstrap Super Admin user check completed.');

    await markBootstrapSeedCompleted();

    logger.info(`[SEED] Penguin RMS bootstrap completed successfully (version ${BOOTSTRAP_SEED_VERSION}).`);
    return {
      status: 'completed',
      version: BOOTSTRAP_SEED_VERSION,
      rolesSeeded: 1,
      permissionsSeeded: permissionMap.size
    };
  } catch (error) {
    try {
      await markBootstrapSeedFailed(error);
    } catch (markerError) {
      logger.error({ err: markerError }, '[SEED] Failed to persist bootstrap failure marker');
    }
    throw error;
  }
}

const direct = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (direct) {
  try {
    await connectDatabase();
    await runSeed();
  } catch (error) {
    logger.error({ err: error }, 'Seeding failed');
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
