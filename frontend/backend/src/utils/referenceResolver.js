import mongoose from 'mongoose';
import Station from '../models/Station.js';
import Operator from '../models/Operator.js';
import DefectCategory from '../models/DefectCategory.js';
import Defect from '../models/Defect.js';
import PurchaseOrder from '../models/PurchaseOrder.js';

const isObjectId = (value) => mongoose.isValidObjectId(value);

function clean(value) {
  return String(value ?? '').trim();
}

export async function resolveStationId(value, { required = false } = {}) {
  const token = clean(value);
  if (!token) {
    if (required) throw new Error('Station is required.');
    return null;
  }

  const row = isObjectId(token)
    ? await Station.findById(token).select('_id name').lean()
    : await Station.findOne({ name: token, status: 'Active' }).select('_id name').lean();

  if (!row) {
    if (required) throw new Error('Selected station does not exist or is inactive.');
    return null;
  }

  return row._id;
}

export async function resolveOperatorId(value, { required = false } = {}) {
  const token = clean(value);
  if (!token) {
    if (required) throw new Error('Operator is required.');
    return null;
  }

  const row = isObjectId(token)
    ? await Operator.findById(token).select('_id name employeeCode stationIds').lean()
    : await Operator.findOne({
        $or: [{ employeeCode: token }, { name: token }],
        status: 'Active'
      }).select('_id name employeeCode stationIds').lean();

  if (!row) {
    if (required) throw new Error('Selected operator does not exist or is inactive.');
    return null;
  }

  return row._id;
}

export async function resolveOperatorIds(values) {
  const input = Array.isArray(values) ? values : [];
  const ids = [];

  for (const value of input) {
    const id = await resolveOperatorId(value);
    if (id && !ids.some((item) => String(item) === String(id))) ids.push(id);
  }

  return ids;
}

export async function resolveCategoryId(value, { required = false } = {}) {
  const token = clean(value);
  if (!token) {
    if (required) throw new Error('Defect category is required.');
    return null;
  }

  const row = isObjectId(token)
    ? await DefectCategory.findById(token).select('_id name').lean()
    : await DefectCategory.findOne({ $or: [{ code: token }, { name: token }], status: 'Active' }).select('_id name').lean();

  if (!row) {
    if (required) throw new Error('Selected defect category does not exist or is inactive.');
    return null;
  }

  return row._id;
}

export async function resolveCategory(value, options = {}) {
  const token = clean(value);
  if (!token) return null;

  const row = isObjectId(token)
    ? await DefectCategory.findById(token).select('_id name code').lean()
    : await DefectCategory.findOne({ $or: [{ code: token }, { name: token }], status: 'Active' }).select('_id name code').lean();

  if (!row && options.required) throw new Error('Selected defect category does not exist or is inactive.');
  return row || null;
}


export async function resolveDefectId(value, { required = false } = {}) {
  const token = clean(value);
  if (!token) {
    if (required) throw new Error('Defect is required.');
    return null;
  }

  const row = isObjectId(token)
    ? await Defect.findById(token).select('_id name code categoryId').lean()
    : await Defect.findOne({ $or: [{ code: token }, { name: token }], status: 'Active' }).select('_id name code categoryId').lean();

  if (!row) {
    if (required) throw new Error('Selected defect does not exist or is inactive.');
    return null;
  }

  return row._id;
}

export async function resolvePurchaseOrderId(value, { required = false } = {}) {
  const token = clean(value);
  if (!token) {
    if (required) throw new Error('Purchase order is required.');
    return null;
  }

  const row = isObjectId(token)
    ? await PurchaseOrder.findById(token).select('_id poNumber').lean()
    : await PurchaseOrder.findOne({ poNumber: token }).select('_id poNumber').lean();

  if (!row) {
    if (required) throw new Error('Selected purchase order does not exist.');
    return null;
  }

  return row._id;
}
