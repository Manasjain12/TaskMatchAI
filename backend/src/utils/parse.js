/** Returns an integer for ints / numeric strings like "5", otherwise null. */
export function toInt(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

/** Returns a finite number for numbers / numeric strings, otherwise null. */
export function toNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Trims a string to a column's maximum length (null/undefined become null). */
export function clip(value, maxLength) {
  if (value === null || value === undefined) return null;
  return String(value).slice(0, maxLength);
}
