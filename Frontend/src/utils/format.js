const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const formatDate = (value) => (value ? dateTime.format(new Date(value)) : '—');
export const formatNumber = (value) => Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const plural = (count, word) => `${formatNumber(count)} ${word}${Number(count) === 1 ? '' : 's'}`;
export const getInitials = (name) => String(name || '?').split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');

/** 3725 -> "1:02:05", 65 -> "01:05" */
export function formatClock(seconds) {
  const pad = (value) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const rest = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}

/** API time -> value for a datetime-local input, in this computer's time zone. */
export function toLocalInput(iso) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
