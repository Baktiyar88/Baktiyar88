// About: a `git log --graph` panel. Each line about the person is a commit.

import { shortHash } from '../hash.mjs';
import { esc, delayClasses, prompt, wrapText, CHAR_W } from '../svg.mjs';

const W = 1280;
const TOP = 104;
const STEP = 52;
const GRAPH_X = 48;
const TEXT_X = 76;
const FONT = 18;

export function build({ config, theme }) {
  const d = delayClasses('d');
  const items = config.about;
  if (items.length === 0) return [];
  const lastY = TOP + (items.length - 1) * STEP;
  const lineLen = Math.max(1, lastY - TOP);
  const branch = `<line class="a draw ${d.cls(0.3)}" x1="${GRAPH_X}" y1="${TOP - 6}" x2="${GRAPH_X}" y2="${lastY - 6}" `
    + `stroke="${theme.levels[2]}" stroke-width="3" stroke-dasharray="${lineLen}"/>`;
  const maxChars = Math.floor((1100 - TEXT_X) / (FONT * CHAR_W));
  const rows = items.map((item, i) => {
    const y = TOP + i * STEP;
    const at = 0.3 + (items.length > 1 ? (i / (items.length - 1)) * 2.6 : 0);
    const head = i === 0 ? ' <tspan class="ac b">(HEAD -&gt; main)</tspan>' : '';
    const room = maxChars - (i === 0 ? 23 : 8);
    const message = wrapText(item.message, room, 1)[0] ?? '';
    const marker = `<rect class="a pop ${d.cls(at)}" x="${GRAPH_X - 8}" y="${y - 14}" width="16" height="16" rx="3" fill="${theme.levels[i === 0 ? 4 : 3]}"/>`;
    const text = `<text class="t a rise ${d.cls(at + 0.1)}" x="${TEXT_X}" y="${y}" font-size="${FONT}">`
      + `<tspan class="ac">${shortHash(item.message)}</tspan>${head} ${esc(message)}</text>`;
    const date = `<text class="t m a fade ${d.cls(at + 0.25)}" x="${W - 32}" y="${y}" font-size="16" text-anchor="end">${esc(item.date)}</text>`;
    return marker + text + date;
  });
  const css = '.draw{animation-name:draw}'
    + `@keyframes draw{0%{stroke-dashoffset:${lineLen}}22%,88%{stroke-dashoffset:0}93%,100%{stroke-dashoffset:${lineLen}}}`;
  return {
    id: 'about',
    file: 'about',
    layout: 'full',
    width: W,
    height: lastY + 40,
    title: 'About me as a git log',
    alt: `About: ${items.map((i) => `${i.message} (${i.date})`).join('; ')}`,
    body: prompt(32, 46, 'git log --graph --oneline') + branch + rows.join(''),
    css: css + d.css(),
  };
}

