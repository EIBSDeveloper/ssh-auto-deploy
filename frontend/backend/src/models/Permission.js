import mongoose from 'mongoose';
import { modelOptions } from './modelOptions.js';
import { ACTIONS } from '../constants/permissions.js';

const { Schema, model, models } = mongoose;
const schema = new Schema({
  key: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true, match: /^[a-z][a-z0-9-]*$/ },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 500 },
  category: { type: String, default: 'operations', trim: true, maxlength: 80 },
  section: { type: String, default: 'Main', trim: true, maxlength: 80 },
  actions: { type: [{ type: String, enum: ACTIONS }], default: () => [...ACTIONS] },
  superAdminOnly: { type: Boolean, default: false },
  active: { type: Boolean, default: true, index: true },
  system: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 100 }
}, modelOptions);

schema.index({ active: 1, sortOrder: 1 });
export default models.Permission || model('Permission', schema, 'permissions');
