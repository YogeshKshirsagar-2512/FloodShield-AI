const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Deterministic UTC+05:30 (IST) date/time formatter so SSR and browser hydration
 * always render identical strings without locale/timezone mismatches.
 */
function toISTParts(iso: string) {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  // Offset by +5h30m in milliseconds
  const ist = new Date(parsed.getTime() + 330 * 60_000);
  return {
    day: pad2(ist.getUTCDate()),
    month: MONTHS[ist.getUTCMonth()],
    year: ist.getUTCFullYear(),
    hours24: ist.getUTCHours(),
    minutes: pad2(ist.getUTCMinutes()),
  };
}

export function formatDate(iso: string): string {
  const p = toISTParts(iso);
  if (!p) return iso || '—';
  return `${p.day} ${p.month} ${p.year}`;
}

export function formatTime(iso: string): string {
  const p = toISTParts(iso);
  if (!p) return iso || '—';
  const period = p.hours24 >= 12 ? 'PM' : 'AM';
  const h12 = p.hours24 % 12 || 12;
  return `${pad2(h12)}:${p.minutes} ${period}`;
}

export function formatDateTime(iso: string): string {
  const p = toISTParts(iso);
  if (!p) return iso || '—';
  const period = p.hours24 >= 12 ? 'PM' : 'AM';
  const h12 = p.hours24 % 12 || 12;
  return `${p.day} ${p.month} ${p.year}, ${pad2(h12)}:${p.minutes} ${period}`;
}
