const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '₹0';
  return inrFormatter.format(num);
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function toInputDateValue(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function getTodayInputDate() {
  return new Date().toISOString().slice(0, 10);
}

export function diffCalendarDays(laterStr, earlierStr) {
  if (!laterStr || !earlierStr) return 0;
  const later = new Date(`${laterStr.slice(0, 10)}T00:00:00Z`);
  const earlier = new Date(`${earlierStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(later.getTime()) || Number.isNaN(earlier.getTime())) return 0;
  return Math.round((later.getTime() - earlier.getTime()) / (24 * 60 * 60 * 1000));
}
