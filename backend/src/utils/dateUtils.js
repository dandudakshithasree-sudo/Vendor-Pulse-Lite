const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Normalize a Date or ISO date string to UTC midnight (00:00:00.000Z).
 * Returns null when input is empty or invalid.
 */
export function normalizeToUtcDay(value) {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * Return today's date normalized to UTC midnight.
 */
export function getTodayUtcDay() {
  return normalizeToUtcDay(new Date());
}

/**
 * Whole calendar day difference (later - earlier) in UTC.
 */
export function diffDaysUtc(later, earlier) {
  const laterDay = normalizeToUtcDay(later);
  const earlierDay = normalizeToUtcDay(earlier);
  if (!laterDay || !earlierDay) return 0;
  return Math.round((laterDay.getTime() - earlierDay.getTime()) / MS_PER_DAY);
}

/**
 * Normalize supplier name by collapsing consecutive whitespace and trimming.
 */
export function normalizeSupplierName(name) {
  if (typeof name !== 'string') return '';
  return name.trim().replace(/\s+/g, ' ');
}
