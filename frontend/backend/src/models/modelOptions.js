import { formatDateTime } from '../utils/dateTime.js';

export const modelOptions = {
  timestamps: true,
  versionKey: false,
  strict: 'throw',
  minimize: false,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      if (ret.createdAt) ret.createdAtLocal = formatDateTime(ret.createdAt);
      if (ret.updatedAt) ret.updatedAtLocal = formatDateTime(ret.updatedAt);
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
      delete ret.refreshTokenHash;
      return ret;
    }
  },
  toObject: { virtuals: true }
};
