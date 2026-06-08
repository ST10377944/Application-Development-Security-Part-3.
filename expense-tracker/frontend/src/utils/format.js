// utils/format.js
export const CATEGORIES = ['Food','Transport','Entertainment','Shopping','Health','Utilities','Other'];

export const CAT_COLORS = {
  Food:          '#f97316',
  Transport:     '#3b82f6',
  Entertainment: '#a855f7',
  Shopping:      '#ec4899',
  Health:        '#22d3ee',
  Utilities:     '#eab308',
  Other:         '#6b7280',
};

export function formatCurrency(amount, currency = 'ZAR') {
  return new Intl.NumberFormat('en-ZA', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

export function monthStart(dateISO) {
  return dateISO.slice(0, 7) + '-01';
}

export function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}

export function pct(spent, limit) {
  if (!limit || limit <= 0) return 0;
  return Math.min((spent / limit) * 100, 100);
}

export function progressColor(p) {
  if (p >= 100) return '#ff4d6a';
  if (p >= 80)  return '#f5a623';
  return '#22d3a0';
}
