// Stack: the tools as square tiles with logos, flipping in one by one.

import { iconSvg } from '../icons.mjs';
import { num, esc, delayClasses, prompt, textWidth } from '../svg.mjs';

const W = 1280;
const PER_ROW = 8;
const PAD = 32;
const GAP = 12;
const TOP = 76;
const TILE_H = 118;
const TILE_W = (W - PAD * 2 - GAP * (PER_ROW - 1)) / PER_ROW;

function tile(tool, i, theme, d) {
  const col = i % PER_ROW;
  const row = Math.floor(i / PER_ROW);
  const x = PAD + col * (TILE_W + GAP);
  const y = TOP + row * (TILE_H + GAP);
  const cx = x + TILE_W / 2;
  let size = 15;
  while (size > 10 && textWidth(tool.name, size) > TILE_W - 16) size -= 1;
  return `<g class="a flip ${d.cls(0.2 + i * 0.12)}">`
    + `<rect x="${num(x)}" y="${num(y)}" width="${num(TILE_W)}" height="${TILE_H}" rx="10" fill="${theme.levels[0]}" stroke="${theme.border}"/>`
    + iconSvg(tool.icon, cx - 20, y + 22, 40, theme.text)
    + `<text class="t" x="${num(cx)}" y="${y + 96}" font-size="${size}" text-anchor="middle">${esc(tool.name)}</text>`
    + '</g>';
}

export function build({ config, theme }) {
  const tools = config.stack;
  if (tools.length === 0) return [];
  const d = delayClasses('d');
  const rows = Math.ceil(tools.length / PER_ROW);
  return {
    id: 'stack',
    file: 'stack',
    layout: 'full',
    width: W,
    height: TOP + rows * (TILE_H + GAP) - GAP + PAD,
    title: 'Tech stack',
    alt: `Stack: ${tools.map((t) => t.name).join(', ')}`,
    body: prompt(PAD, 46, 'ls ~/tech-stack') + tools.map((t, i) => tile(t, i, theme, d)).join(''),
    css: d.css(),
  };
}
