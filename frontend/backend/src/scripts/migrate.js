import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import Migration from '../models/Migration.js';
import User from '../models/User.js';
import Role from '../models/Role.js';
import Permission from '../models/Permission.js';
import RolePermission from '../models/RolePermission.js';
import RefreshSession from '../models/RefreshSession.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Station from '../models/Station.js';
import Operator from '../models/Operator.js';
import DefectCategory from '../models/DefectCategory.js';
import Defect from '../models/Defect.js';
import WorkOrder from '../models/WorkOrder.js';
import QAInspection from '../models/QAInspection.js';
import Carton from '../models/Carton.js';
import Setting from '../models/Setting.js';
import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';
import QAChecklistItem from '../models/QAChecklistItem.js';
import logger from '../utils/logger.js';
import mongoose from 'mongoose';

const migrations = [

  {
    key: '004_foreign_key_integrity',
    description: 'Convert legacy display-name relationship fields to MongoDB ObjectId references and synchronize reverse station/operator links.',
    run: async () => {
      const db = mongoose.connection.db;
      if (!db) throw new Error('MongoDB connection is not available for foreign-key migration.');

      const users = db.collection('users');
      const stations = db.collection('stations');
      const operators = db.collection('operators');
      const roles = db.collection('roles');
      const categories = db.collection('defect_categories');
      const defects = db.collection('defects');
      const workOrders = db.collection('work_orders');
      const purchaseOrders = db.collection('purchase_orders');
      const inspections = db.collection('qa_inspections');
      const cartons = db.collection('cartons');

      const isObjectId = (value) => value instanceof mongoose.Types.ObjectId || mongoose.isValidObjectId(value);
      const objectId = (value) => value instanceof mongoose.Types.ObjectId ? value : new mongoose.Types.ObjectId(String(value));
      const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\\]\\]/g, '\\\\$&');

      const stationByToken = async (token) => {
        const value = String(token ?? '').trim();
        if (!value) return null;
        if (isObjectId(value)) {
          const row = await stations.findOne({ _id: objectId(value) }, { projection: { _id: 1, name: 1 } });
          if (row) return row;
        }
        return stations.findOne(
          { name: { $regex: `^${escapeRegex(value)}$`, $options: 'i' }, status: 'Active' },
          { projection: { _id: 1, name: 1 } }
        );
      };

      const operatorByToken = async (token) => {
        const value = String(token ?? '').trim();
        if (!value) return null;
        if (isObjectId(value)) {
          const row = await operators.findOne({ _id: objectId(value) }, { projection: { _id: 1, name: 1 } });
          if (row) return row;
        }
        return operators.findOne(
          { $or: [{ employeeCode: value }, { name: { $regex: `^${escapeRegex(value)}$`, $options: 'i' } }] },
          { projection: { _id: 1, name: 1 } }
        );
      };

      const categoryByToken = async (token) => {
        const value = String(token ?? '').trim();
        if (!value) return null;
        if (isObjectId(value)) {
          const row = await categories.findOne({ _id: objectId(value) }, { projection: { _id: 1, name: 1 } });
          if (row) return row;
        }
        return categories.findOne(
          { $or: [{ code: value }, { name: { $regex: `^${escapeRegex(value)}$`, $options: 'i' } }] },
          { projection: { _id: 1, name: 1 } }
        );
      };

      const defectByToken = async (token) => {
        const value = String(token ?? '').trim();
        if (!value) return null;
        if (isObjectId(value)) {
          const row = await defects.findOne({ _id: objectId(value) }, { projection: { _id: 1 } });
          if (row) return row;
        }
        return defects.findOne(
          { $or: [{ code: value }, { name: { $regex: `^${escapeRegex(value)}$`, $options: 'i' } }] },
        );
      };

      const purchaseOrderByToken = async (token) => {
        const value = String(token ?? '').trim();
        if (!value) return null;
        if (isObjectId(value)) {
          const row = await purchaseOrders.findOne({ _id: objectId(value) }, { projection: { _id: 1 } });
          if (row) return row;
        }
        return purchaseOrders.findOne({ poNumber: value }, { projection: { _id: 1 } });
      };

      const workOrderByToken = async (token) => {
        const value = String(token ?? '').trim();
        if (!value) return null;
        if (isObjectId(value)) {
          const row = await workOrders.findOne({ _id: objectId(value) }, { projection: { _id: 1 } });
          if (row) return row;
        }
        return workOrders.findOne(
          { $or: [{ garmentId: value }, { qrId: value }, { reworkId: value }] },
          { projection: { _id: 1 } }
        );
      };

      // Users: stationId must reference stations._id, never the station name.
      const userDocs = await users.find({ stationId: { $exists: true, $nin: [null, ''] } }).toArray();
      for (const user of userDocs) {
        if (isObjectId(user.stationId)) continue;
        const station = await stationByToken(user.stationId);
        if (station) {
          await users.updateOne({ _id: user._id }, { $set: { stationId: station._id }, $unset: { stationLegacyName: '' } });
        } else {
          await users.updateOne({ _id: user._id }, { $set: { stationLegacyName: String(user.stationId), stationId: null } });
        }
      }

      // Existing users with a station (or an Operator role) must have a
      // corresponding Operator record. This backfills the relationship for
      // databases created before user/operator connectivity was enforced.
      const activeUsers = await users.find({ status: 'active' }).toArray();
      for (const user of activeUsers) {
        const role = user.roleId ? await roles.findOne({ _id: user.roleId }, { projection: { key: 1, name: 1 } }) : null;
        const roleText = `${role?.key || ''} ${role?.name || ''}`.toLowerCase();
        const shouldBeOperator = Boolean(user.stationId) || roleText.includes('operator');
        if (!shouldBeOperator) continue;

        let operator = await operators.findOne({ userId: user._id });
        if (!operator && user.employeeId) {
          operator = await operators.findOne({ employeeCode: user.employeeId });
        }

        const stationIds = user.stationId ? [user.stationId] : [];
        const payload = {
          userId: user._id,
          roleId: role?._id || null,
          name: user.name,
          employeeCode: user.employeeId || `OPR-${String(user._id).slice(-6).toUpperCase()}`,
          role: role?.name || 'Station Operator',
          phone: user.phone || '',
          email: user.email || '',
          stationIds,
          status: 'Active'
        };

        if (operator) {
          await operators.updateOne({ _id: operator._id }, { $set: payload });
        } else {
          try {
            await operators.insertOne(payload);
          } catch (error) {
            if (error?.code !== 11000) throw error;
            const byCode = await operators.findOne({ employeeCode: payload.employeeCode });
            if (byCode) await operators.updateOne({ _id: byCode._id }, { $set: payload });
          }
        }
      }

      // Operators: stationIds must reference stations._id.
      const operatorDocs = await operators.find({ stationIds: { $exists: true, $type: 'array' } }).toArray();
      for (const operator of operatorDocs) {
        const resolved = [];
        for (const value of operator.stationIds || []) {
          const station = await stationByToken(value);
          if (station && !resolved.some((id) => String(id) === String(station._id))) resolved.push(station._id);
        }
        await operators.updateOne({ _id: operator._id }, { $set: { stationIds: resolved } });
      }

      // Stations: operatorIds must reference operators._id.
      const stationDocs = await stations.find({ operatorIds: { $exists: true, $type: 'array' } }).toArray();
      for (const station of stationDocs) {
        const resolved = [];
        for (const value of station.operatorIds || []) {
          const operator = await operatorByToken(value);
          if (operator && !resolved.some((id) => String(id) === String(operator._id))) resolved.push(operator._id);
        }
        await stations.updateOne({ _id: station._id }, { $set: { operatorIds: resolved } });
      }

      // Defects: categoryId must reference defect_categories._id.
      const defectDocs = await defects.find({ categoryId: { $exists: true, $nin: [null, ''] } }).toArray();
      for (const defect of defectDocs) {
        if (isObjectId(defect.categoryId)) continue;
        const category = await categoryByToken(defect.categoryId);
        if (category) await defects.updateOne({ _id: defect._id }, { $set: { categoryId: category._id, categoryName: category.name } });
      }

      // Work orders: stationId/operatorId must reference the master records.
      const workOrderDocs = await workOrders.find({ $or: [{ stationId: { $exists: true, $nin: [null, ''] } }, { operatorId: { $exists: true, $nin: [null, ''] } }] }).toArray();
      for (const row of workOrderDocs) {
        const update = {};
        if (row.purchaseOrderId && !isObjectId(row.purchaseOrderId)) {
          const purchaseOrder = await purchaseOrderByToken(row.purchaseOrderId);
          update.purchaseOrderId = purchaseOrder?._id || null;
        } else if (!row.purchaseOrderId && row.poNumber) {
          const purchaseOrder = await purchaseOrderByToken(row.poNumber);
          update.purchaseOrderId = purchaseOrder?._id || null;
        }
        if (row.defectId && !isObjectId(row.defectId)) {
          const defect = await defectByToken(row.defectId);
          update.defectId = defect?._id || null;
        } else if (!row.defectId && row.defectCategory) {
          const defect = await defectByToken(row.defectCategory);
          update.defectId = defect?._id || null;
        }
        if (row.stationId && !isObjectId(row.stationId)) {
          const station = await stationByToken(row.stationId);
          update.stationId = station?._id || null;
        }
        if (row.operatorId && !isObjectId(row.operatorId)) {
          const operator = await operatorByToken(row.operatorId);
          update.operatorId = operator?._id || null;
        }
        if (Object.keys(update).length) await workOrders.updateOne({ _id: row._id }, { $set: update });
      }

      // QA inspections: all relationship IDs become real ObjectId references.
      const inspectionDocs = await inspections.find({}).toArray();
      for (const row of inspectionDocs) {
        const update = {};
        if (row.workOrderId && !isObjectId(row.workOrderId)) {
          const workOrder = await workOrderByToken(row.workOrderId);
          if (workOrder) update.workOrderId = workOrder._id;
        }
        if (row.purchaseOrderId && !isObjectId(row.purchaseOrderId)) {
          const purchaseOrder = await purchaseOrderByToken(row.purchaseOrderId);
          update.purchaseOrderId = purchaseOrder?._id || null;
        } else if (!row.purchaseOrderId && row.poNumber) {
          const purchaseOrder = await purchaseOrderByToken(row.poNumber);
          update.purchaseOrderId = purchaseOrder?._id || null;
        }
        if (row.defectId && !isObjectId(row.defectId)) {
          const defect = await defectByToken(row.defectId);
          update.defectId = defect?._id || null;
        } else if (!row.defectId && row.defectCategory) {
          const defect = await defectByToken(row.defectCategory);
          update.defectId = defect?._id || null;
        }
        if (row.operatorId && !isObjectId(row.operatorId)) {
          const operator = await operatorByToken(row.operatorId);
          update.operatorId = operator?._id || null;
        } else if (!row.operatorId && row.operatorName) {
          const operator = await operatorByToken(row.operatorName);
          update.operatorId = operator?._id || null;
        }
        if (row.stationId && !isObjectId(row.stationId)) {
          const station = await stationByToken(row.stationId);
          update.stationId = station?._id || null;
        }
        if (row.returnStationId && !isObjectId(row.returnStationId)) {
          const station = await stationByToken(row.returnStationId);
          update.returnStationId = station?._id || null;
        }
        if (Object.keys(update).length) await inspections.updateOne({ _id: row._id }, { $set: update });
      }

      // Cartons: garmentIds are WorkOrder ObjectIds, while garmentId/qrId remain business identifiers.
      const cartonDocs = await cartons.find({}).toArray();
      for (const carton of cartonDocs) {
        const update = {};
        if (carton.purchaseOrderId && !isObjectId(carton.purchaseOrderId)) {
          const purchaseOrder = await purchaseOrderByToken(carton.purchaseOrderId);
          update.purchaseOrderId = purchaseOrder?._id || null;
        } else if (!carton.purchaseOrderId && carton.poNumber) {
          const purchaseOrder = await purchaseOrderByToken(carton.poNumber);
          update.purchaseOrderId = purchaseOrder?._id || null;
        }
        if (Array.isArray(carton.garmentIds)) {
          const resolved = [];
          for (const value of carton.garmentIds || []) {
            const workOrder = await workOrderByToken(value);
            if (workOrder && !resolved.some((id) => String(id) === String(workOrder._id))) resolved.push(workOrder._id);
          }
          update.garmentIds = resolved;
        }
        if (Object.keys(update).length) await cartons.updateOne({ _id: carton._id }, { $set: update });
      }

      // Rebuild the reverse station/operator relationship from the canonical Operator.stationIds.
      await stations.updateMany({}, { $set: { operatorIds: [] } });
      const canonicalOperators = await operators.find({ status: 'Active' }, { projection: { _id: 1, stationIds: 1 } }).toArray();
      for (const operator of canonicalOperators) {
        if (operator.stationIds?.length) {
          await stations.updateMany(
            { _id: { $in: operator.stationIds } },
            { $addToSet: { operatorIds: operator._id } }
          );
        }
      }
    }
  },
  {
    key: '005_master_generated_codes',
    description: 'Create immutable backend-generated STN/CAT/DEF labels without changing the manual code field.',
    run: async () => {
      const db = mongoose.connection.db;
      if (!db) throw new Error('MongoDB connection is not available for master generated-code migration.');

      const collections = [
         { name: 'stations', prefix: 'STN', sequenceKey: 'stations-generated-code' },
        { name: 'defect_categories', prefix: 'CAT', sequenceKey: 'categories-generated-code' },
        { name: 'defects', prefix: 'DEF', sequenceKey: 'defects-generated-code' }
      ];

      for (const { name, prefix, sequenceKey } of collections) {
        const collection = db.collection(name);
        const indexes = await collection.listIndexes().toArray();
        for (const index of indexes) {
          if (index.key && index.key.autoGeneratedCode === 1) {
            await collection.dropIndex(index.name);
          }
        }

        const rows = await collection.find({}).sort({ createdAt: 1, _id: 1 }).toArray();
        const used = new Set();
        const assignedIds = new Set();
        let maxNumber = 0;

        for (const row of rows) {
          const candidate = String(row.generated_code || row.autoGeneratedCode || '').trim().toUpperCase();
          const match = candidate.match(new RegExp(`^${prefix}-(\\d+)$`, 'i'));
          if (match && !used.has(candidate)) {
            used.add(candidate);
            assignedIds.add(String(row._id));
            maxNumber = Math.max(maxNumber, Number(match[1]));
          }
        }

        let nextNumber = 1;
        for (const row of rows) {
          const isAssigned = assignedIds.has(String(row._id));
          let generated = isAssigned ? String(row.generated_code || row.autoGeneratedCode).trim().toUpperCase() : '';
          if (!generated) {
            while (used.has(`${prefix}-${String(nextNumber).padStart(3, '0')}`)) nextNumber += 1;
            generated = `${prefix}-${String(nextNumber).padStart(3, '0')}`;
            used.add(generated);
            maxNumber = Math.max(maxNumber, nextNumber);
            nextNumber += 1;
          }
          await collection.updateOne(
            { _id: row._id },
            { $set: { generated_code: generated }, $unset: { autoGeneratedCode: '' } }
          );
        }

        // Sequence counters belong in the dedicated `sequences` collection,
        // never in stations / defect_categories / defects.
        await db.collection('sequences').updateOne(
          { _id: sequenceKey },
          { $max: { value: maxNumber } },
          { upsert: true }
        );
        await collection.createIndex({ generated_code: 1 }, { unique: true, name: 'generated_code_1' });
      }
    }
  },
  {
    key: '006_master_generated_codes_repair',
    description: 'Repair legacy master generated_code fields while preserving manual code values.',
    run: async () => {
      const db = mongoose.connection.db;
      if (!db) throw new Error('MongoDB connection is not available for master generated-code repair migration.');

      const collections = [
         { name: 'stations', prefix: 'STN', sequenceKey: 'stations-generated-code' },
        { name: 'defect_categories', prefix: 'CAT', sequenceKey: 'categories-generated-code' },
        { name: 'defects', prefix: 'DEF', sequenceKey: 'defects-generated-code' }
      ];

      for (const { name, prefix, sequenceKey } of collections) {
        const collection = db.collection(name);
        const indexes = await collection.listIndexes().toArray();
        for (const index of indexes) {
          if (index.key && index.key.autoGeneratedCode === 1) {
            await collection.dropIndex(index.name);
          }
        }

        const rows = await collection.find({}).sort({ createdAt: 1, _id: 1 }).toArray();
        const used = new Set();
        const assignedIds = new Set();
        let maxNumber = 0;

        for (const row of rows) {
          const candidate = String(row.generated_code || row.autoGeneratedCode || '').trim().toUpperCase();
          const match = candidate.match(new RegExp(`^${prefix}-(\\d+)$`));
          if (match && !used.has(candidate)) {
            used.add(candidate);
            assignedIds.add(String(row._id));
            maxNumber = Math.max(maxNumber, Number(match[1]));
          }
        }

        let nextNumber = 1;
        for (const row of rows) {
          const isAssigned = assignedIds.has(String(row._id));
          let generated = isAssigned ? String(row.generated_code || row.autoGeneratedCode).trim().toUpperCase() : '';
          if (!generated) {
            while (used.has(`${prefix}-${String(nextNumber).padStart(3, '0')}`)) nextNumber += 1;
            generated = `${prefix}-${String(nextNumber).padStart(3, '0')}`;
            used.add(generated);
            maxNumber = Math.max(maxNumber, nextNumber);
            nextNumber += 1;
          }
          await collection.updateOne(
            { _id: row._id },
            { $set: { generated_code: generated }, $unset: { autoGeneratedCode: '' } }
          );
        }

        // Sequence counters belong in the dedicated `sequences` collection,
        // never in stations / defect_categories / defects.
        await db.collection('sequences').updateOne(
          { _id: sequenceKey },
          { $max: { value: maxNumber } },
          { upsert: true }
        );
        await collection.createIndex({ generated_code: 1 }, { unique: true, name: 'generated_code_1' });
      }
    }
  },
  {
    key: '007_cleanup_master_generated_code_counters',
    description: 'Remove misplaced generated-code counters from master collections and repair counters in the dedicated sequences collection.',
    run: async () => {
      const db = mongoose.connection.db;
      if (!db) throw new Error('MongoDB connection is not available for master generated-code counter cleanup.');

      const sequences = db.collection('sequences');
      const collections = [
         { name: 'stations', prefix: 'STN', sequenceKey: 'stations-generated-code' },
        { name: 'defect_categories', prefix: 'CAT', sequenceKey: 'categories-generated-code' },
        { name: 'defects', prefix: 'DEF', sequenceKey: 'defects-generated-code' }
      ];

      for (const { name, prefix, sequenceKey } of collections) {
        const collection = db.collection(name);
        const rows = await collection.find(
          { generated_code: { $regex: `^${prefix}-(\\d+)$`, $options: 'i' } },
          { projection: { generated_code: 1 } }
        ).toArray();

        const maxNumber = rows.reduce((max, row) => {
          const match = String(row.generated_code || '').match(new RegExp(`^${prefix}-(\\d+)$`, 'i'));
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0);

        // Preserve a higher counter if one already exists; never move a live
        // sequence backwards and risk generating a duplicate code.
        await sequences.updateOne(
          { _id: sequenceKey },
          { $max: { value: maxNumber } },
          { upsert: true }
        );

        // These exact string _ids were mistakenly inserted by migrations 005/006.
        // The value-field condition protects any unrelated legitimate document.
        await collection.deleteOne({
          _id: `${name}-generated-code`,
          value: { $exists: true }
        });
      }
    }
  },
  {
    key: '001_core_collections_and_indexes',
    description: 'Create application collections and enforce production indexes.',
    run: async () => {
      const models = [User, Role, Permission, RolePermission, RefreshSession, PurchaseOrder, Station, Operator, DefectCategory, Defect, WorkOrder, QAInspection, Carton, Setting, AuditLog, Notification];
      for (const Model of models) await Model.createIndexes();
      await Migration.createIndexes();
    }
  },
  {
    key: '002_qa_checklist_collection_and_indexes',
    description: 'Create indexes for shared QA inspection checklist records.',
    run: async () => { await QAChecklistItem.createIndexes(); }
  },
  {
    key: '003_sidebar_rbac_catalog_indexes',
    description: 'Ensure production indexes for dynamic sidebar permissions and role assignments.',
    run: async () => {
      await Permission.createIndexes();
      await Role.createIndexes();
      await RolePermission.createIndexes();
      await User.createIndexes();
    }
  }
];

export async function ensureForeignKeyIntegrity() {
  const migration = migrations.find((item) => item.key === '004_foreign_key_integrity');
  if (!migration) throw new Error('Foreign-key integrity migration is not registered.');
  if (await Migration.exists({ key: migration.key })) return false;

  logger.info({ migration: migration.key }, 'Applying required production foreign-key integrity migration');
  await migration.run();
  await Migration.create({ key: migration.key, description: migration.description, appliedAt: new Date() });
  logger.info({ migration: migration.key }, 'Required production foreign-key integrity migration applied');
  return true;
}

export async function ensureMasterGeneratedCodeIntegrity() {
  const migration = migrations.find((item) => item.key === '006_master_generated_codes_repair');
  if (!migration) throw new Error('Master generated-code repair migration is not registered.');
  if (await Migration.exists({ key: migration.key })) return false;

  logger.info({ migration: migration.key }, 'Applying required production master generated-code migration');
  await migration.run();
  await Migration.create({ key: migration.key, description: migration.description, appliedAt: new Date() });
  logger.info({ migration: migration.key }, 'Required production master generated-code migration applied');
  return true;
}

export async function runMigrations() {
  for (const migration of migrations) {
    const exists = await Migration.exists({ key: migration.key });
    if (exists) continue;
    logger.info({ migration: migration.key }, 'Applying migration');
    await migration.run();
    await Migration.create({ key: migration.key, description: migration.description, appliedAt: new Date() });
    logger.info({ migration: migration.key }, 'Migration applied');
  }
  return migrations.length;
}

const direct = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (direct) {
  try { await connectDatabase(); await runMigrations(); logger.info('Migrations completed'); }
  catch (error) { logger.error({ err: error }, 'Migration failed'); process.exitCode = 1; }
  finally { await disconnectDatabase(); }
}
