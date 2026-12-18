// Streak: the year of contributions; then the longest streak lights up day by day.

import { streaks, fmtDate, fmtInt, monthName } from '../stats.mjs';
import { weekday, monthOf } from '../dates.mjs';
import { num, esc, delayClasses, prompt } from '../svg.mjs';

const W = 1280;
const H = 300;
const PAD = 32;
const GRAPH_Y = 96;
const GRAPH_MAX_W = 800;
const STATS_X = 880;

const plural = (n, word) => `${fmtInt(n)} ${word}${n === 1 ? '' : 's'}`;

function range(run) {
  if (run.length === 0) return '';
  const years = run.start.slice(0, 4) !== run.end.slice(0, 4);
  return run.length === 1 ? fmtDate(run.start, years) : `${fmtDate(run.start, years)} – ${fmtDate(run.end, years)}`;
}

function layout(days) {
  const first = days.length ? weekday(days[0].date) : 0;
  const cols = Math.max(1, Math.ceil((days.length + first) / 7));
  const pitch = Math.min(15, GRAPH_MAX_W / cols);
  const pos = (i) => ({ col: Math.floor((i + first) / 7), row: (i + first) % 7 });
  return { pitch, cell: pitch * 0.8, pos };
}

function monthLabels(days, grid) {
  const out = [];
  let lastCol = -10;
  days.forEach((day, i) => {
    if (day.date.slice(8) !== '01') return;
    const { col } = grid.pos(i);
    if (col - lastCol < 3) return;
    lastCol = col;
    out.push(`<text class="t m" x="${num(PAD + col * grid.pitch)}" y="${GRAPH_Y - 10}" font-size="12">${monthName(monthOf(day.date))}</text>`);
  });
  return out.join('');
}

function statBlock(y, value, label, cls, delay, d) {
  return `<g class="a rise ${d.cls(delay)}">`
    + `<text class="t b${cls}" x="${STATS_X}" y="${y}" font-size="30">${esc(value)}</text>`
    + `<text class="t m" x="${STATS_X}" y="${y + 24}" font-size="14">${esc(label)}</text></g>`;
}

export function build({ data, theme }) {
  const d = delayClasses('d');
  const days = data.calendar.days;
  const grid = layout(days);
  const s = streaks(days);
  const xy = (i) => {
    const { col, row } = grid.pos(i);
    return { x: num(PAD + col * grid.pitch), y: num(GRAPH_Y + row * grid.pitch), col };
  };
  // One animated group per week column, never one per day: hundreds of
  // separately animated squares make the profile page lag.
  const byWeek = (rects) => [...rects.reduce((m, [col, r]) => m.set(col, [...(m.get(col) ?? []), r]), new Map())];
  const square = (x, y, extra) => `<rect x="${x}" y="${y}" width="${num(grid.cell)}" height="${num(grid.cell)}" rx="2" ${extra}/>`;
  const squares = byWeek(days.map((day, i) => {
    const { x, y, col } = xy(i);
    return [col, square(x, y, `fill="${theme.levels[day.level]}"`)];
  })).map(([col, rects]) => `<g class="a fade ${d.cls(0.1 + col * 0.025)}">${rects.join('')}</g>`);
  const lit = [];
  if (s.longest.length > 0) {
    const from = days.findIndex((day) => day.date === s.longest.start);
    const weeks = byWeek(Array.from({ length: s.longest.length }, (_, k) => {
      const { x, y, col } = xy(from + k);
      return [col, square(x, y, `fill="${theme.levels[4]}" stroke="${theme.text}" stroke-width="1.2"`)];
    }));
    const step = Math.min(0.5, 3.5 / weeks.length);
    weeks.forEach(([, rects], k) => lit.push(`<g class="a pop ${d.cls(1.8 + k * step)}">${rects.join('')}</g>`));
  }
  const both = (data.calendar.sources ?? []).includes('GitLab');
  const where = both ? 'GitHub + GitLab' : 'GitHub';
  const totalLabel = both ? 'contributions, GitHub + GitLab' : 'contributions in the last year';
  const stats = statBlock(112, fmtInt(s.total), totalLabel, '', 1.2, d)
    + statBlock(180, plural(s.current.length, 'day'), `current streak${s.current.length ? ` · ${range(s.current)}` : ''}`, '', 1.4, d)
    + statBlock(248, plural(s.longest.length, 'day'), `longest streak${s.longest.length ? ` · ${range(s.longest)}` : ''}`, ' ac', 1.6, d);
  return {
    id: 'streak',
    file: 'streak',
    layout: 'full',
    width: W,
    height: H,
    title: 'Contribution streak',
    alt: `Contributions on ${where}: ${fmtInt(s.total)} in the last year, current streak ${plural(s.current.length, 'day')}, longest streak ${plural(s.longest.length, 'day')}`,
    body: prompt(PAD, 46, 'git log --since="1 year ago"') + monthLabels(days, grid) + squares.join('') + lit.join('') + stats,
    css: d.css(),
    sample: data.sample,
  };
}
