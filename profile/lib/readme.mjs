// README.md for GitHub and a local preview page, both from the same card rows.

import { esc } from './svg.mjs';

const WIDTH = { full: '100%', half: '49%', link: '23%' };
const PER_ROW = { full: 1, half: 2, link: 4 };

/** Cards grouped into rows: full cards alone, half cards in pairs, links four in a row. */
export function rows(cards) {
  const out = [];
  for (const card of cards) {
    const last = out[out.length - 1];
    const fits = last && last[0].layout === card.layout && last.length < PER_ROW[card.layout];
    if (fits) last.push(card);
    else out.push([card]);
  }
  return out;
}

const path = (card, mode) => `profile/cards/${card.file}-${mode}.svg`;

function link(card, inner) {
  return card.href ? `<a href="${esc(card.href)}">${inner}</a>` : inner;
}

function picture(card) {
  const img = `<img src="${path(card, 'light')}" width="${WIDTH[card.layout]}" alt="${esc(card.alt)}">`;
  return link(card, `<picture><source media="(prefers-color-scheme: dark)" srcset="${path(card, 'dark')}">${img}</picture>`);
}

export function buildReadme(config, cards) {
  const body = rows(cards).map((row) => `<p align="center">\n${row.map(picture).join('\n')}\n</p>`);
  return [
    `<!-- Made by profile/render.mjs for ${esc(config.login)}. Edit profile/config.json, not this file. -->`,
    ...body,
    '',
  ].join('\n');
}

function column(cards, mode, bg) {
  const html = rows(cards).map((row) => `<p>${row.map((card) => link(card,
    `<img src="${path(card, mode)}" style="width:${WIDTH[card.layout]}" alt="${esc(card.alt)}">`)).join(' ')}</p>`);
  return `<section style="background:${bg}"><h2>${mode}</h2>${html.join('\n')}</section>`;
}

/** Light and dark side by side, each at GitHub's README width. */
export function buildPreview(cards) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Profile preview</title>
<style>
body{margin:0;display:flex;gap:24px;padding:24px;background:#888;font-family:system-ui,sans-serif;align-items:flex-start;flex-wrap:wrap}
section{width:830px;padding:16px 24px;border-radius:12px;text-align:center}
section p{margin:0 0 12px}
h2{margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:.1em;color:#57606a}
img{vertical-align:top}
</style></head><body>
${column(cards, 'light', '#ffffff')}
${column(cards, 'dark', '#0d1117')}
</body></html>
`;
}
