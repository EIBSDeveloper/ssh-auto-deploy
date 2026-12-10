import WorkOrder from '../../models/WorkOrder.js';
import QAInspection from '../../models/QAInspection.js';
import PurchaseOrder from '../../models/PurchaseOrder.js';
import AppError from '../../utils/AppError.js';
import { writeAudit } from '../../services/audit/auditService.js';
import { emitResourceChange } from '../../services/realtime/realtimeService.js';
import { resolveStationId, resolveOperatorId, resolvePurchaseOrderId, resolveDefectId } from '../../utils/referenceResolver.js';
import { nextPrefixedCode } from '../../services/sequence/sequenceService.js';
import { notifyWorkflow } from '../../services/notifications/notificationService.js';
import Operator from '../../models/Operator.js';

const ACTIVE_REWORK_STATUSES = ['Assigned', 'In Progress', 'Sent to QA'];
const TERMINAL_REWORK_STATUSES = ['QA Passed', 'QA Rejected', 'Scrap'];

const transitions = {
  Assigned: ['In Progress'],
  'In Progress': ['In Progress', 'Assigned', 'Sent to QA'],
  'QA Rejected': ['In Progress'],
  'Sent to QA': [],
  'QA Passed': [],
  Packed: [],
  Scrap: []
};

function normalizeScanValue(value) {
  return String(value || '').trim();
}

function scanCandidates(value) {
  const raw = normalizeScanValue(value);
  const candidates = new Set([raw]);

  try {
    const parsed = new URL(raw);
    candidates.add(parsed.href);
    candidates.add(parsed.pathname);
    candidates.add(parsed.pathname.replace(/^\/+/, ''));
    const lastSegment = parsed.pathname.split('/').filter(Boolean).pop();
    if (lastSegment) candidates.add(decodeURIComponent(lastSegment));
  } catch {
    // Plain QR/garment identifiers are already covered by the raw candidate.
  }

  return [...candidates].filter(Boolean);
}

export async function scanGarment(req, res) {
  const value = normalizeScanValue(req.params.code);
  if (!value) throw new AppError('QR or garment code is required.', 422, 'QR_CODE_REQUIRED');

  const candidates = scanCandidates(value);
  const lookup = { $or: [
    { qrId: { $in: candidates } },
    { garmentQrValue: { $in: candidates } },
    { garmentId: { $in: candidates } },
    { reworkId: { $in: candidates } }
  ] };
  const workOrder = await WorkOrder.findOne(lookup).sort({ registeredAt: -1, createdAt: -1 });

  if (!workOrder) {
    return res.json({
      success: true,
      data: { found: false, canRegister: true, scannedValue: value, workOrder: null, inspection: null, purchaseOrder: null }
    });
  }

  const latestInspection = await QAInspection.findOne({ workOrderId: workOrder._id }).sort({ inspectedAt: -1 });
  const purchaseOrder = workOrder.purchaseOrderId
    ? await PurchaseOrder.findById(workOrder.purchaseOrderId)
    : workOrder.poNumber
      ? await PurchaseOrder.findOne({ poNumber: workOrder.poNumber })
      : null;

  const canRegister = TERMINAL_REWORK_STATUSES.includes(workOrder.status);

  res.json({
    success: true,
    data: {
      found: true,
      canRegister,
      scannedValue: value,
      workOrder: workOrder.toJSON(),
      inspection: latestInspection ? latestInspection.toJSON() : null,
      purchaseOrder: purchaseOrder ? purchaseOrder.toJSON() : null,
      workflow: {
        activeStatuses: ACTIVE_REWORK_STATUSES,
        terminalStatuses: TERMINAL_REWORK_STATUSES,
        message: canRegister
          ? `Previous rework ended with ${workOrder.status}. A new rework can be registered against the same purchase order.`
          : `This garment currently has an active rework order with status ${workOrder.status}.`
      }
    }
  });
}

export async function updateWorkOrder(req, res) {
  const row = await WorkOrder.findById(req.params.id);
  if (!row) throw new AppError('Work order not found.', 404, 'WORK_ORDER_NOT_FOUND');
  const body = req.body || {};
  const nextStatus = body.status || row.status;
  if (nextStatus !== row.status && !transitions[row.status]?.includes(nextStatus)) throw new AppError(`Transition from ${row.status} to ${nextStatus} is not allowed.`, 409, 'INVALID_WORKFLOW_TRANSITION');
  for (const key of ['repairDetails', 'repairRemarks', 'materialsUsed']) if (body[key] !== undefined) row[key] = body[key];
  if (body.operatorId !== undefined) row.operatorId = body.operatorId ? await resolveOperatorId(body.operatorId, { required: true }) : null;
  if (body.operator !== undefined) row.operator = body.operator;
  if (body.stationId !== undefined) row.stationId = body.stationId ? await resolveStationId(body.stationId, { required: true }) : null;
  if (body.assignedStation !== undefined) row.assignedStation = body.assignedStation;
  if (body.duration !== undefined) row.duration = Math.max(0, Number(body.duration) || 0);
  if (body.poNumber !== undefined) row.purchaseOrderId = body.poNumber ? await resolvePurchaseOrderId(body.poNumber, { required: true }) : null;
  if (body.defectCategory !== undefined) row.defectId = body.defectCategory ? await resolveDefectId(body.defectCategory, { required: true }) : null;
  if (nextStatus !== row.status) {
    row.status = nextStatus;
    if (nextStatus === 'In Progress' && !row.startedAt) row.startedAt = new Date();
    if (nextStatus === 'Sent to QA') { row.submittedAt = new Date(); }
    row.history.unshift({ title: 'Repair Progress Updated', description: `Status changed to ${nextStatus}. ${body.repairRemarks || ''}`.trim(), date: new Date(), status: 'completed' });
  }
  row.updatedBy = req.user.id; await row.save();
  const assignedOperator = row.operatorId ? await Operator.findById(row.operatorId).select('userId') : null;
  await notifyWorkflow({ actorId: req.user.id, recipientIds: assignedOperator?.userId ? [assignedOperator.userId] : [], eventType: 'work-order.status-updated', title: 'Rework status updated', message: `${row.reworkId} is now ${row.status}.`, payload: { workOrderId: String(row._id), status: row.status } });
  await writeAudit(req, { action: 'work_order.updated', module: 'station-management', title: 'Work order updated', description: `${row.reworkId} changed to ${row.status}`, entityType: 'work_order', entityId: row._id, entityName: row.qrId, metadata: { status: row.status } });
  emitResourceChange({ resource: 'work-orders', module: 'station-management', action: 'updated', entityId: row._id, actorId: req.user.id });
  emitResourceChange({ resource: 'work-orders', module: 'qr-rework', action: 'updated', entityId: row._id, actorId: req.user.id });
  if (row.status === 'Sent to QA') emitResourceChange({ resource: 'qa-queue', module: 'qa-inspection', action: 'created', entityId: row._id, actorId: req.user.id });
  res.json({ success: true, data: row.toJSON() });
}
