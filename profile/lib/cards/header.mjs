// Header: the photo as a 40x40 grid of squares, and the name lit up
// inside a random contribution graph.

import { textCells } from '../pixelfont.mjs';
import { ramp } from '../palette.mjs';
import { seededRandom } from '../hash.mjs';
import { num, esc, delayClasses, textWidth } from '../svg.mjs';

const W = 1280;
const H = 420;
const SHADES = 7;
const FACE = { x: 30, y: 30, pitch: 9, cell: 7.6 };
const NAME = { x: 440, y: 64, cols: 53, rows: 7, pitch: 15, cell: 12.4 };

// Squares are animated in groups (rings, columns), never one by one:
// thousands of separately animated squares make the profile page lag.

function portraitPart(portrait, theme, d) {
  const shades = ramp(theme.levels, SHADES);
  const c = (portrait.grid - 1) / 2;
  const maxDist = Math.hypot(c, c);
  const rings = new Map();
  for (const cell of portrait.cells) {
    const v = theme.mode === 'light' ? 1 - cell.v : cell.v;
    const shade = cell.bg ? 0 : 1 + Math.round(v * (SHADES - 2));
    const ring = d.cls(0.15 + (Math.hypot(cell.x - c, cell.y - c) / maxDist) * 1.4);
    const x = FACE.x + cell.x * FACE.pitch;
    const y = FACE.y + cell.y * FACE.pitch;
    if (!rings.has(ring)) rings.set(ring, []);
    rings.get(ring).push(`<rect class="p${shade}" x="${num(x)}" y="${num(y)}" width="${FACE.cell}" height="${FACE.cell}" rx="1.6"/>`);
  }
  const body = [...rings].map(([ring, rects]) => `<g class="a fade ${ring}">${rects.join('')}</g>`).join('');
  const css = shades.map((s, i) => `.p${i}{fill:${s}}`).join('');
  return { body, css };
}

function namePart(config, theme, d) {
  const text = textCells(config.name);
  const offset = Math.max(0, Math.floor((NAME.cols - text.width) / 2));
  const lit = new Set(text.cells.map(([x, y]) => `${x + offset},${y}`));
  const rnd = seededRandom(`${config.login}:header`);
  const L = theme.levels;
  // Bottom layer: a random contribution graph that never moves.
  // Top layer: the finished name, one fading group per column, left to right.
  const random = [];
  const columns = [];
  const clip = [];
  const cell = (x, y, level) => `<rect class="f${level}" x="${x}" y="${y}" width="${NAME.cell}" height="${NAME.cell}" rx="2.4"/>`;
  for (let col = 0; col < NAME.cols; col += 1) {
    const finished = [];
    for (let row = 0; row < NAME.rows; row += 1) {
      const start = rnd() < 0.35 ? 0 : 1 + Math.floor(rnd() * 4);
      const end = lit.has(`${col},${row}`) ? 4 : 0;
      const x = num(NAME.x + col * NAME.pitch);
      const y = num(NAME.y + row * NAME.pitch);
      random.push(cell(x, y, start));
      finished.push(cell(x, y, end));
      if (end === 4) clip.push(`<rect x="${x}" y="${y}" width="${NAME.cell}" height="${NAME.cell}" rx="2.4"/>`);
    }
    columns.push(`<g class="a fade ${d.cls(0.6 + col * 0.035)}">${finished.join('')}</g>`);
  }
  const rects = [...random, ...columns];
  const span = NAME.cols * NAME.pitch + 140;
  const css = [
    L.map((c, i) => `.f${i}{fill:${c}}`).join(''),
    '.sweep{animation-name:sweep;opacity:0}',
    `@keyframes sweep{0%,26%{opacity:0;transform:translateX(0)}28%{opacity:1}42%{opacity:1;transform:translateX(${span}px)}44%,100%{opacity:0;transform:translateX(${span}px)}}`,
  ].join('');
  const body = `<defs><linearGradient id="sw" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/>`
    + `<stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
    + `<clipPath id="nm">${clip.join('')}</clipPath></defs>`
    + `<g>${rects.join('')}</g>`
    + `<g clip-path="url(#nm)"><rect class="a sweep" x="${NAME.x - 140}" y="${NAME.y}" width="140" height="${NAME.rows * NAME.pitch}" fill="url(#sw)"/></g>`;
  return { body, css };
}

function textPart(config, theme, d) {
  const handle = `@${config.login}${config.location ? ` · ${config.location}` : ''}`;
  const right = NAME.x + NAME.cols * NAME.pitch;
  const legendY = 368;
  let x = right - textWidth('More', 13);
  const legend = [`<text class="t m" x="${num(x)}" y="${legendY}" font-size="13">More</text>`];
  for (let i = 4; i >= 0; i -= 1) {
    x -= 8 + 12 + (i === 4 ? 0 : 3);
    legend.push(`<rect class="a pop ${d.cls(2.8 + i * 0.08)}" x="${num(x)}" y="${legendY - 11}" width="12" height="12" rx="2.4" fill="${theme.levels[i]}"/>`);
  }
  x -= 8 + textWidth('Less', 13);
  legend.push(`<text class="t m" x="${num(x)}" y="${legendY}" font-size="13">Less</text>`);
  const body = `<text class="t b a rise ${d.cls(2.5)}" x="${NAME.x}" y="236" font-size="40">${esc(config.role)}</text>`
    + `<text class="t m a rise ${d.cls(2.75)}" x="${NAME.x}" y="280" font-size="20">${esc(handle)}</text>`
    + `<g class="a fade ${d.cls(2.8)}">${legend.join('')}</g>`;
  return { body, css: '' };
}

export function build({ config, theme, portrait }) {
  const d = delayClasses('d');
  const parts = [portraitPart(portrait, theme, d), namePart(config, theme, d), textPart(config, theme, d)];
  const where = config.location ? `, ${config.location}` : '';
  return {
    id: 'header',
    file: 'header',
    layout: 'full',
    width: W,
    height: H,
    title: `${config.name}, ${config.role}${where}`,
    alt: `${config.name}: ${config.role}${where}. Portrait and name drawn with contribution squares.`,
    body: parts.map((p) => p.body).join(''),
    css: parts.map((p) => p.css).join('') + d.css(),
  };
}
