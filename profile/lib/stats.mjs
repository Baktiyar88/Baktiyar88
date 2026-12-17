// Pure calculations used by the cards. No I/O here, so it is easy to test.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Number of blocks for a tower. Log scale, so 2 and 2000 both fit on one card. */
export function logBlocks(value, max = 10) {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(max, 1 + Math.round(Math.log10(value) * 3));
}

const EMPTY_RUN = Object.freeze({ length: 0, start: null, end: null });

/**
 * Longest and current streak from calendar days sorted by date.
 * An empty last day (today, not over yet) does not break the current streak.
 */
export function streaks(days) {
  const total = days.reduce((sum, d) => sum + (d.count > 0 ? d.count : 0), 0);
  let longest = EMPTY_RUN;
  let run = EMPTY_RUN;
  for (const d of days) {
    if (d.count > 0) {
      run = run.length === 0
        ? { length: 1, start: d.date, end: d.date }
        : { length: run.length + 1, start: run.start, end: d.date };
      if (run.length > longest.length) longest = run;
    } else {
      run = EMPTY_RUN;
    }
  }
  return { total, longest: { ...longest }, current: currentRun(days) };
}

function currentRun(days) {
  let i = days.length - 1;
  if (i >= 0 && days[i].count <= 0) i -= 1;
  if (i < 0 || days[i].count <= 0) return { ...EMPTY_RUN };
  const end = days[i].date;
  let length = 0;
  while (i >= 0 && days[i].count > 0) {
    length += 1;
    i -= 1;
  }
  return { length, start: days[i + 1].date, end };
}

/**
 * Languages as 100 squares: the biggest `maxItems` languages plus "Other".
 * Uses the largest remainder, so the squares always add up to exactly 100.
 */
export function percentSquares(langs, maxItems = 4, total = 100) {
  const merged = new Map();
  for (const l of langs) {
    if (!l || !(l.size > 0)) continue;
    const prev = merged.get(l.name);
    merged.set(l.name, { name: l.name, color: l.color ?? prev?.color, size: (prev?.size ?? 0) + l.size });
  }
  const sorted = [...merged.values()].sort((a, b) => b.size - a.size);
  if (sorted.length === 0) return [];
  const top = sorted.slice(0, maxItems);
  const restSize = sorted.slice(maxItems).reduce((s, l) => s + l.size, 0);
  const items = restSize > 0 ? [...top, { name: 'Other', size: restSize, other: true }] : top;
  const sum = items.reduce((s, l) => s + l.size, 0);
  const exact = items.map((l) => (l.size / sum) * total);
  const squares = exact.map(Math.floor);
  let left = total - squares.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    squares[i] += 1;
    left -= 1;
  }
  return items.map((l, i) => ({ ...l, squares: squares[i], percent: exact[i] }));
}

/** GitHub-like levels: 0 for none, then quartiles of the busy days. */
export function levelsFor(days) {
  const busy = days.filter((d) => d.count > 0).map((d) => d.count).sort((a, b) => a - b);
  const q = (p) => busy[Math.min(busy.length - 1, Math.floor(busy.length * p))] ?? 0;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  return days.map((d) => {
    if (d.count <= 0) return { ...d, level: 0 };
    const level = 1 + cuts.filter((c) => d.count > c).length;
    return { ...d, level: Math.min(4, level) };
  });
}

/** '2026-03-05' -> 'Mar 5' or 'Mar 5, 2026'. */
export function fmtDate(iso, withYear = false) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const s = `${MONTHS[m - 1]} ${d}`;
  return withYear ? `${s}, ${y}` : s;
}

export function fmtInt(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function monthName(index) {
  return MONTHS[index];
}
