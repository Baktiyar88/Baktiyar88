// Logos from simple-icons; a simple line icon when simple-icons has none.

import * as simpleIcons from 'simple-icons';
import { num } from './svg.mjs';

const BY_SLUG = new Map(
  Object.values(simpleIcons).filter((i) => i && typeof i.slug === 'string').map((i) => [i.slug, i]),
);

// 24x24 line icons, drawn with a stroke.
const LINE_ICONS = {
  java: 'M5 10h11v4a5.5 5.5 0 0 1-11 0zM16 11h1.5a2.5 2.5 0 0 1 0 5H15M8 3.5c0 1.5 1.5 1.5 1.5 3M12 3.5c0 1.5 1.5 1.5 1.5 3M4 21h14',
  csharp: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
  openwebui: 'M4 5h16v11H9l-5 4zM8 10.5h8',
  linkedin: 'M4 4h16v16H4zM8 10.5V16M8 7.5v.01M11.5 16v-5.5M11.5 13a2.5 2.5 0 0 1 5 0v3',
  email: 'M3 6h18v12H3zM3.5 6.5 12 13l8.5-6.5',
  instagram: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM16.5 7.5v.01',
  repo: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12',
  box: 'M4 4h16v16H4z',
};

/** Whether a logo exists for the slug (from simple-icons or our line icons). */
export function hasIcon(slug) {
  return BY_SLUG.has(slug) || Object.hasOwn(LINE_ICONS, slug);
}

/** An icon at (x, y), `size` px wide, in one colour. */
export function iconSvg(slug, x, y, size, color) {
  const s = num(size / 24);
  const at = `transform="translate(${num(x)} ${num(y)}) scale(${s})"`;
  const logo = BY_SLUG.get(slug);
  if (logo) return `<path ${at} d="${logo.path}" fill="${color}"/>`;
  const d = Object.hasOwn(LINE_ICONS, slug) ? LINE_ICONS[slug] : LINE_ICONS.box;
  return `<path ${at} d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
}
