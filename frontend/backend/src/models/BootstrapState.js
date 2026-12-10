import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;

const schema = new Schema(
  {
    _id: { type: String, required: true },
    version: { type: Number, required: true, default: 0 },
    status: { type: String, enum: ['running', 'completed', 'failed'], required: true, default: 'running' },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    lockUntil: { type: Date, default: null },
    lastError: { type: String, default: null, maxlength: 2000 }
  },
  { timestamps: true, versionKey: false, collection: 'bootstrap_states' }
);

schema.index({ status: 1, lockUntil: 1 });

export default models.BootstrapState || model('BootstrapState', schema);
