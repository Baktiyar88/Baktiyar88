// Footer: `git push origin main`, a bar of squares filling up, then "Everything up-to-date".

import { esc, delayClasses, prompt } from '../svg.mjs';

const W = 1280;
const H = 156;
const PAD = 32;
const BAR = { count: 40, pitch: 18, cell: 14, y: 72 };

export function build({ config, theme }) {
  const d = delayClasses('d');
  const L = theme.levels;
  const squares = [];
  for (let i = 0; i < BAR.count; i += 1) {
    squares.push(`<rect class="a fill ${d.cls(0.5 + i * 0.06)}" x="${PAD + i * BAR.pitch}" y="${BAR.y}" width="${BAR.cell}" height="${BAR.cell}" rx="3"/>`);
  }
  const done = 0.5 + BAR.count * 0.06;
  const barEnd = PAD + BAR.count * BAR.pitch;
  const css = `.fill{animation-name:fill;fill:${L[4]}}`
    + `@keyframes fill{0%{fill:${L[0]}}3%,88%{fill:${L[4]}}91%,100%{fill:${L[0]}}}`;
  const body = prompt(PAD, 50, 'git push origin main', 18)
    + squares.join('')
    + `<text class="t m a fade ${d.cls(done)}" x="${barEnd + 10}" y="85" font-size="16">100%</text>`
    + `<text class="t a rise ${d.cls(done + 0.25)}" x="${PAD}" y="128" font-size="18">Everything up-to-date</text>`
    + `<text class="t m" x="${W - PAD}" y="128" font-size="14" text-anchor="end">${esc(`${config.login}/${config.login}`)}</text>`;
  return {
    id: 'footer',
    file: 'footer',
    layout: 'full',
    width: W,
    height: H,
    title: 'git push origin main: Everything up-to-date',
    alt: 'git push origin main — Everything up-to-date',
    body,
    css: css + d.css(),
  };
}
