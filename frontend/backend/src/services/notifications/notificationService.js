import Notification from '../../models/Notification.js';
import User from '../../models/User.js';
import { emitToUser } from '../realtime/realtimeService.js';

export async function notifyWorkflow({ actorId, title, message, eventType, payload = null, recipientIds = [] }) {
  const admins = await User.find({ roleKey: 'superadmin', status: 'active' }).select('_id');
  const ids = [...new Set([...(admins.map((u) => String(u._id))), ...(recipientIds || []).map(String), ...(actorId ? [String(actorId)] : [])])];
  if (!ids.length) return;
  const rows = await Notification.insertMany(ids.map((recipientId) => ({ recipientId, eventType, title, message, payload })));
  rows.forEach((row) => emitToUser(row.recipientId, 'notification:new', row.toJSON()));
}
