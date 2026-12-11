import { getDashboardSummary } from '../../services/dashboard/dashboardService.js';

export async function summary(req, res) {
  res.json({ success: true, data: await getDashboardSummary(req.query) });
}
