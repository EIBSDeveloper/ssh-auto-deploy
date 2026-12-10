import mongoose from 'mongoose';
import { modelOptions } from './modelOptions.js';

const { Schema, model, models } = mongoose;

const schema = new Schema({
  _id: { type: String, required: true },
  value: { type: Number, required: true, min: 0, default: 0 }
}, modelOptions);

export default models.Sequence || model('Sequence', schema, 'sequences');
