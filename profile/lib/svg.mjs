// SVG building blocks shared by every card: escaping, the card frame,
// the looping animations and small layout helpers.

import { accent } from './palette.mjs';

/** One loop of every card: build, hold, clear. All keyframes share it. */
export const CYCLE = 12;
/** Width of one character of JetBrains Mono, as a share of the font size. */
export const CHAR_W = 0.6;

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Short number for coordinates: 12.3456 -> "12.35". */
export const num = (v) => String(Math.round(v * 100) / 100);

export const textWidth = (str, size) => [...String(str)].length * size * CHAR_W;

/** Split text into at most `maxLines` lines of `maxChars`; the last one ends with … if cut. */
export function wrapText(text, maxChars, maxLines) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length <= maxChars) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines.map((l) => cut(l, maxChars));
  const kept = lines.slice(0, maxLines - 1);
  const rest = lines.slice(maxLines - 1).join(' ');
  return [...kept, cut(rest, maxChars, true)];
}

function cut(text, maxChars, force = false) {
  if (!force && text.length <= maxChars) return text;
  const room = text.slice(0, maxChars - 1);
  const space = room.lastIndexOf(' ');
  const base = space > maxChars / 2 ? room.slice(0, space) : room;
  return `${base.trimEnd()}…`;
}

/** Animation delays as reusable classes (.d12 = 0.6s), so big grids stay small. */
export function delayClasses(prefix = 'd', step = 0.05) {
  const used = new Map();
  return {
    cls(seconds) {
      const k = Math.max(0, Math.round(seconds / step));
      if (!used.has(k)) used.set(k, `${prefix}${k}`);
      return used.get(k);
    },
    css() {
      return [...used].map(([k, c]) => `.${c}{animation-delay:${num(k * step)}s}`).join('');
    },
  };
}

/**
 * Shared CSS. The resting state of every element is the finished card;
 * the keyframes only move it away from that state and back.
 */
export function baseCss(theme) {
  const hold = '88%';
  const out = '91%,100%';
  return [
    `.t{font-family:JBM,ui-monospace,SFMono-Regular,Menlo,monospace;fill:${theme.text}}`,
    `.m{fill:${theme.muted}}.b{font-weight:700}.ac{fill:${accent(theme)}}`,
    `.a{animation-duration:${CYCLE}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:cubic-bezier(.2,.8,.2,1)}`,
    '.pop,.flip{transform-box:fill-box;transform-origin:center}',
    '.pop{animation-name:pop}.fade{animation-name:fade}.rise{animation-name:rise}',
    '.flip{animation-name:flip}.drop{animation-name:drop}',
    `@keyframes pop{0%{opacity:0;transform:scale(.2)}3%,${hold}{opacity:1;transform:scale(1)}${out}{opacity:0;transform:scale(.2)}}`,
    `@keyframes fade{0%{opacity:0}4%,${hold}{opacity:1}${out}{opacity:0}}`,
    `@keyframes rise{0%{opacity:0;transform:translateX(-14px)}4%,${hold}{opacity:1;transform:translateX(0)}${out}{opacity:0;transform:translateX(-14px)}}`,
    `@keyframes flip{0%{opacity:0;transform:scaleX(0)}4%,${hold}{opacity:1;transform:scaleX(1)}${out}{opacity:0;transform:scaleX(0)}}`,
    `@keyframes drop{0%{opacity:0;transform:translateY(-40px)}4%,${hold}{opacity:1;transform:translateY(0)}${out}{opacity:0;transform:translateY(-40px)}}`,
    '@media (prefers-reduced-motion:reduce){.a{animation:none!important}}',
  ].join('');
}

function sampleBadge(width, theme) {
  const label = 'Sample data';
  const w = textWidth(label, 12) + 20;
  const x = width - w - 16;
  return `<g><rect x="${num(x)}" y="14" width="${num(w)}" height="22" rx="11" fill="${theme.levels[0]}" stroke="${theme.border}"/>`
    + `<text class="t m" x="${num(x + 10)}" y="29" font-size="12">${label}</text></g>`;
}

/** The whole card: size, title for screen readers, fonts, styles, background and border. */
export function frame({ width, height, theme, title, body, css = '', fontCss = '', sample = false }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title">`
    + `<title id="title">${esc(title)}</title>`
    + `<style>${fontCss}${baseCss(theme)}${css}</style>`
    + `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.bg}" stroke="${theme.border}"/>`
    + body
    + (sample ? sampleBadge(width, theme) : '')
    + '</svg>';
}

/** A terminal prompt line used as the title of most cards: "$ git log". */
export function prompt(x, y, command, size = 16) {
  return `<text class="t m" x="${num(x)}" y="${num(y)}" font-size="${size}"><tspan class="ac">$</tspan> ${esc(command)}</text>`;
}

/** All text inside <text> elements, to know which letters the embedded font needs. */
export function collectText(svg) {
  const out = [];
  for (const m of svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)) {
    out.push(m[1].replace(/<[^>]+>/g, ''));
  }
  return out.join('')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
