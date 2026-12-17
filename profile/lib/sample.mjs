// Sample data for when nothing was fetched yet. Cards that use it get a "Sample data" label.

import { seededRandom } from './hash.mjs';
import { addDays, weekday } from './dates.mjs';
import { levelsFor } from './stats.mjs';

const SAMPLE_STATS = Object.freeze({ commits: 486, prs: 24, issues: 11, stars: 7, repos: 12, followers: 3 });
const SAMPLE_LANGUAGES = Object.freeze([
  { name: 'TypeScript', size: 420_000 }, { name: 'Python', size: 260_000 },
  { name: 'Go', size: 150_000 }, { name: 'JavaScript', size: 90_000 },
  { name: 'Java', size: 40_000 }, { name: 'C#', size: 25_000 },
]);

/** One year of made-up activity ending today, starting on a Sunday like GitHub's graph. */
export function sampleData(config, today) {
  const rnd = seededRandom(`${config.login}:sample`);
  let start = addDays(today, -364);
  start = addDays(start, -weekday(start));
  const raw = [];
  for (let date = start; date <= today; date = addDays(date, 1)) {
    const wd = weekday(date);
    const busyDay = wd > 0 && wd < 6 ? 0.78 : 0.4;
    const count = rnd() < busyDay ? 1 + Math.floor(rnd() ** 2 * 12) : 0;
    raw.push({ date, count });
  }
  const days = levelsFor(raw);
  const total = days.reduce((s, d) => s + d.count, 0);
  return {
    sample: true,
    login: config.login,
    calendar: { total, days },
    stats: { ...SAMPLE_STATS },
    languages: SAMPLE_LANGUAGES.map((l) => ({ ...l })),
  };
}
