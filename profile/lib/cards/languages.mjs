// Languages: 100 squares, each one is 1% of the code.

import { percentSquares } from '../stats.mjs';
import { esc, delayClasses, prompt, wrapText } from '../svg.mjs';

const W = 630;
const H = 320;
const PAD = 32;
const GRID = { x: PAD, y: 74, pitch: 21, cell: 17 };
const LEGEND_X = 280;

const colorOf = (item, i, theme) => (item.other ? theme.border : theme.levels[4 - Math.min(i, 3)]);

export function build({ config, data, theme }) {
  const d = delayClasses('d');
  const exclude = new Set(config.excludeLanguages);
  const items = percentSquares(data.languages.filter((l) => !exclude.has(l.name)), 4);
  const owner = [];
  items.forEach((item, i) => {
    for (let k = 0; k < item.squares; k += 1) owner.push(i);
  });
  const squares = [];
  for (let k = 0; k < 100; k += 1) {
    const x = GRID.x + (k % 10) * GRID.pitch;
    const y = GRID.y + Math.floor(k / 10) * GRID.pitch;
    const i = owner[k];
    const fill = i === undefined ? theme.levels[0] : colorOf(items[i], i, theme);
    const anim = i === undefined ? '' : ` class="a pop ${d.cls(0.2 + k * 0.025)}"`;
    squares.push(`<rect${anim} x="${x}" y="${y}" width="${GRID.cell}" height="${GRID.cell}" rx="3" fill="${fill}"/>`);
  }
  const legend = items.map((item, i) => {
    const y = 100 + i * 36;
    const pct = item.squares > 0 ? `${item.squares}%` : '<1%';
    const name = wrapText(item.name, 18, 1)[0];
    return `<g class="a rise ${d.cls(0.3 + i * 0.2)}">`
      + `<rect x="${LEGEND_X}" y="${y - 13}" width="14" height="14" rx="3" fill="${colorOf(item, i, theme)}"/>`
      + `<text class="t" x="${LEGEND_X + 24}" y="${y}" font-size="16">${esc(name)}</text>`
      + `<text class="t m" x="${W - PAD}" y="${y}" font-size="16" text-anchor="end">${esc(pct)}</text></g>`;
  });
  if (items.length === 0) {
    legend.push(`<text class="t m" x="${LEGEND_X}" y="100" font-size="16">No languages yet</text>`);
  }
  return {
    id: 'languages',
    file: 'languages',
    layout: 'half',
    width: W,
    height: H,
    title: 'Languages',
    alt: items.length
      ? `Languages: ${items.map((it) => `${it.name} ${it.squares}%`).join(', ')}`
      : 'Languages: none yet',
    body: prompt(PAD, 46, 'github-linguist') + squares.join('') + legend.join(''),
    css: d.css(),
    sample: data.sample,
  };
}

