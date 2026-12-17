// Checks profile/data/github.json before the cards trust it.

import { isIsoDate, addDays } from './dates.mjs';

const STAT_KEYS = ['commits', 'prs', 'issues', 'stars', 'repos', 'followers'];
const count = (v) => Number.isInteger(v) && v >= 0;

/** Returns clean data or throws with what is wrong. */
export function normalizeData(raw) {
  const errors = [];
  const days = raw?.calendar?.days;
  if (!Array.isArray(days) || days.length === 0) errors.push('calendar.days must be a non-empty list');
  const cleanDays = (Array.isArray(days) ? days : []).map((d, i) => {
    if (!isIsoDate(d?.date) || !count(d?.count) || !count(d?.level) || d.level > 4) {
      errors.push(`calendar.days[${i}] is broken`);
    }
    return { date: d?.date, count: d?.count, level: d?.level };
  });
  for (let i = 1; errors.length === 0 && i < cleanDays.length; i += 1) {
    if (cleanDays[i].date !== addDays(cleanDays[i - 1].date, 1)) {
      errors.push(`calendar.days must go day by day, with no gap: ${cleanDays[i - 1].date} → ${cleanDays[i].date}`);
      break;
    }
  }
  const stats = {};
  for (const k of STAT_KEYS) {
    if (!count(raw?.stats?.[k])) errors.push(`stats.${k} must be a whole number`);
    stats[k] = raw?.stats?.[k];
  }
  if (raw?.stats?.gitlab !== undefined) {
    if (!count(raw.stats.gitlab)) errors.push('stats.gitlab must be a whole number');
    stats.gitlab = raw.stats.gitlab;
  }
  const sources = Array.isArray(raw?.calendar?.sources)
    ? raw.calendar.sources.filter((s) => s === 'GitHub' || s === 'GitLab')
    : ['GitHub'];
  const langs = Array.isArray(raw?.languages) ? raw.languages : [];
  const languages = langs
    .filter((l) => typeof l?.name === 'string' && Number.isFinite(l?.size) && l.size > 0)
    .map((l) => ({ name: l.name, size: l.size, color: typeof l.color === 'string' ? l.color : undefined }));
  if (errors.length) {
    throw new Error(`profile/data/github.json has problems:\n- ${errors.slice(0, 10).join('\n- ')}`);
  }
  const total = cleanDays.reduce((s, d) => s + d.count, 0);
  return { sample: false, login: raw.login, calendar: { total, days: cleanDays, sources }, stats, languages };
}
