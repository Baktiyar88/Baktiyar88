// Links: one small button card per link. Links without a url are skipped.

import { iconSvg } from '../icons.mjs';
import { accent } from '../palette.mjs';
import { esc, delayClasses } from '../svg.mjs';

const W = 300;
const H = 72;

function button(link, theme) {
  const d = delayClasses('d');
  return {
    id: 'link',
    file: `link-${link.type}`,
    layout: 'link',
    href: link.url,
    width: W,
    height: H,
    title: link.label,
    alt: link.label,
    body: `<g class="a pop ${d.cls(0.2)}">${iconSvg(link.type, 24, 22, 28, accent(theme))}</g>`
      + `<text class="t b a rise ${d.cls(0.35)}" x="66" y="45" font-size="20">${esc(link.label)}</text>`
      + `<text class="t m a fade ${d.cls(0.6)}" x="${W - 24}" y="45" font-size="20" text-anchor="end">↗</text>`,
    css: d.css(),
  };
}

export function build({ config, theme }) {
  return config.links.filter((l) => l.url).map((l) => button(l, theme));
}
