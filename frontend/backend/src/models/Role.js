import mongoose from 'mongoose';
import { modelOptions } from './modelOptions.js';
const { Schema, model, models } = mongoose;
const schema = new Schema({
  code: { type: String, trim: true, uppercase: true, maxlength: 40, default: '' },
  key: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true, match: /^[a-z][a-z0-9_]*$/ },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 500 },
  // Cached module keys for the role editor. RolePermission remains authoritative.
  modules: { type: [String], default: [] },
  systemRole: { type: Boolean, default: false, index: true },
  active: { type: Boolean, default: true, index: true },
  sortOrder: { type: Number, default: 100 }
}, modelOptions);

schema.index({ active: 1, sortOrder: 1, name: 1 });
schema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: 'string', $gt: '' } } });
export default models.Role || model('Role', schema, 'roles');
