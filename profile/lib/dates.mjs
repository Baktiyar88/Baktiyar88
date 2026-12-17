// Calendar dates as 'YYYY-MM-DD' strings, always in UTC.

const DAY_MS = 86_400_000;

export const toIso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const parseIso = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const addDays = (iso, n) => toIso(parseIso(iso) + n * DAY_MS);
/** 0 = Sunday ... 6 = Saturday, like GitHub's contribution graph rows. */
export const weekday = (iso) => new Date(parseIso(iso)).getUTCDay();
export const monthOf = (iso) => Number(iso.slice(5, 7)) - 1;
export const todayIso = () => toIso(Date.now());

export function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseIso(value));
}
