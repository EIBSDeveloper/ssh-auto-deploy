import RolePermission from '../../models/RolePermission.js';
import WorkOrder from '../../models/WorkOrder.js';
import Carton from '../../models/Carton.js';

async function allowedModules(roleId) {
  const assignments = await RolePermission.find({ roleId, active: true })
    .populate({ path: 'permissionId', match: { active: true }, select: 'key' })
    .lean();
  return new Set(assignments
    .filter((item) => item.permissionId && (item.actions?.view === true || item.actions?.manage === true))
    .map((item) => item.permissionId.key));
}

export async function summary(req, res) {
  const modules = await allowedModules(req.user.roleId);
  const result = {};

  const [qrRework, qaInspection, packing] = await Promise.all([
    modules.has('qr-rework')
      ? WorkOrder.countDocuments({ status: { $in: ['Assigned', 'In Progress', 'QA Rejected'] } })
      : Promise.resolve(0),
    modules.has('qa-inspection')
      ? WorkOrder.countDocuments({ status: 'Sent to QA' })
      : Promise.resolve(0),
    modules.has('packing')
      ? Promise.all([
          WorkOrder.countDocuments({ status: 'QA Passed', cartonId: '' }),
          Carton.countDocuments({ dispatchStatus: 'Ready for Dispatch' })
        ]).then(([readyGarments, readyCartons]) => readyGarments + readyCartons)
      : Promise.resolve(0)
  ]);

  if (modules.has('qr-rework')) result['qr-rework'] = qrRework;
  if (modules.has('qa-inspection')) result['qa-inspection'] = qaInspection;
  if (modules.has('packing')) result.packing = packing;

  res.json({ success: true, data: result });
}
