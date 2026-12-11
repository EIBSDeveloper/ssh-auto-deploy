import Sequence from '../../models/Sequence.js';

function normalizePrefix(prefix) {
  return String(prefix || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export async function nextSequence(sequenceKey, initialValue = 0) {
  const key = String(sequenceKey);
  try {
    const created = await Sequence.create({ _id: key, value: Number(initialValue) + 1 });
    return created.value;
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }

  const sequence = await Sequence.findOneAndUpdate(
    { _id: key },
    { $inc: { value: 1 } },
    { new: true, runValidators: true }
  );
  if (!sequence) throw new Error(`Sequence '${key}' could not be allocated.`);
  return sequence.value;
}

export async function nextPrefixedCode({ sequenceKey, prefix, model, field = 'code', width = 3 }) {
  const normalizedPrefix = normalizePrefix(prefix);
  if (!normalizedPrefix) throw new Error('A code prefix is required.');

  const regex = new RegExp(`^${normalizedPrefix}-\\d+$`, 'i');
  const existing = await model.find({ [field]: regex }).select(field).lean();
  const highestExisting = existing.reduce((max, item) => {
    const match = String(item[field] || '').match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  const number = await nextSequence(sequenceKey, highestExisting);
  return `${normalizedPrefix}-${String(number).padStart(width, '0')}`;
}
