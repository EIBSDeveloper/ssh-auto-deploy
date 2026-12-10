import PurchaseOrder from '../../models/PurchaseOrder.js';
import WorkOrder from '../../models/WorkOrder.js';
import Station from '../../models/Station.js';
import Carton from '../../models/Carton.js';
import QAInspection from '../../models/QAInspection.js';
import AuditLog from '../../models/AuditLog.js';

function rangeFromQuery(query = {}) {
  const now = new Date();
  const from = query.from ? new Date(String(query.from)) : new Date(now);
  const to = query.to ? new Date(`${String(query.to).slice(0, 10)}T23:59:59.999`) : new Date(now);

  if (!query.from) from.setHours(0, 0, 0, 0);
  if (!query.to) to.setHours(23, 59, 59, 999);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return null;
  }

  return { from, to };
}

export async function getDashboardSummary(query = {}) {
  const range = rangeFromQuery(query);
  if (!range) throw new Error('Invalid dashboard date range.');

  const { from, to } = range;

  const [purchaseOrders, workOrderStatus, activeStations, openCartons, inspectionsToday, recentActivity, workOrders, stations, inspections] = await Promise.all([
    PurchaseOrder.countDocuments({ status: 'Active' }),
    WorkOrder.aggregate([
      { $match: { registeredAt: { $gte: from, $lte: to } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Station.countDocuments({ status: 'Active' }),
    Carton.countDocuments({ status: 'Open' }),
    QAInspection.countDocuments({ inspectedAt: { $gte: from, $lte: to } }),
    AuditLog.find({ createdAt: { $gte: from, $lte: to } }).sort({ createdAt: -1 }).limit(10).select('action module title description actorName entityName createdAt'),
    WorkOrder.find({ registeredAt: { $gte: from, $lte: to } }).sort({ registeredAt: -1 }).limit(10000),
    Station.find().sort({ name: 1 }),
    QAInspection.find({ inspectedAt: { $gte: from, $lte: to } }).sort({ inspectedAt: -1 }).limit(10000)
  ]);

  const statuses = Object.fromEntries(workOrderStatus.map((row) => [row._id, row.count]));
  const workOrderJson = workOrders.map((row) => row.toJSON());
  const stationJson = stations.map((row) => row.toJSON());
  const inspectionJson = inspections.map((row) => row.toJSON());

  return {
    range: { from, to },
    kpis: {
      activePurchaseOrders: purchaseOrders,
      totalWorkOrders: workOrderJson.length,
      assigned: statuses.Assigned || 0,
      inProgress: statuses['In Progress'] || 0,
      awaitingQA: statuses['Sent to QA'] || 0,
      qaPassed: statuses['QA Passed'] || 0,
      qaRejected: statuses['QA Rejected'] || 0,
      packed: statuses.Packed || 0,
      scrap: statuses.Scrap || 0,
      activeStations,
      openCartons,
      inspectionsToday
    },
    workflow: ['Assigned', 'In Progress', 'Sent to QA', 'QA Passed', 'QA Rejected', 'Packed', 'Scrap'].map((status) => ({ status, count: statuses[status] || 0 })),
    workOrders: workOrderJson,
    stations: stationJson,
    inspections: inspectionJson,
    recentActivity: recentActivity.map((event) => event.toJSON())
  };
} 
