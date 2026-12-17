// GitLab activity from the public calendar (date -> number of contributions).
// No token and no project names: only counts per day.

import { isIsoDate } from './dates.mjs';
import { levelsFor } from './stats.mjs';

/** Checks GitLab's calendar.json: { "YYYY-MM-DD": count }. */
export function parseGitlabCalendar(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('GitLab calendar: expected an object of date → count');
  }
  const out = {};
  for (const [date, n] of Object.entries(raw)) {
    if (!isIsoDate(date) || !Number.isInteger(n) || n < 0) {
      throw new Error(`GitLab calendar: bad entry "${date}": ${n}`);
    }
    out[date] = n;
  }
  return out;
}

/**
 * Adds GitLab counts to the GitHub days (only days already on the graph)
 * and recounts the levels for the sum. Returns new objects.
 */
export function mergeCalendar(days, extraByDate) {
  let extra = 0;
  const summed = days.map((d) => {
    const n = Object.hasOwn(extraByDate, d.date) ? extraByDate[d.date] : 0;
    extra += n;
    return { date: d.date, count: d.count + n };
  });
  const merged = levelsFor(summed);
  return { days: merged, total: merged.reduce((s, d) => s + d.count, 0), extra };
}
