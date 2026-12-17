// Projects: a heading card, then one half-width card per repo (each is a link).

import { iconSvg } from '../icons.mjs';
import { languageColor } from '../palette.mjs';
import { num, esc, delayClasses, wrapText, textWidth, CHAR_W } from '../svg.mjs';

const FULL_W = 1280;
const W = 630;
const H = 176;
const PAD = 32;

function heading(count) {
  return {
    id: 'projects',
    file: 'projects',
    layout: 'full',
    width: FULL_W,
    height: 86,
    title: 'Projects',
    alt: 'Projects',
    body: `<text class="t b" x="${PAD}" y="54" font-size="28">Projects</text>`
      + `<text class="t m" x="${FULL_W - PAD}" y="54" font-size="16" text-anchor="end"><tspan class="ac">$</tspan> ls ~/repos | head -${count}</text>`,
    css: '',
  };
}

function chips(tags, x0, y, theme, d) {
  const out = [];
  let x = x0;
  tags.forEach((tag, i) => {
    const w = textWidth(tag, 13) + 20;
    if (x + w > W - PAD) return;
    out.push(`<g class="a pop ${d.cls(1 + i * 0.15)}">`
      + `<rect x="${num(x)}" y="${y - 17}" width="${num(w)}" height="24" rx="12" fill="${theme.levels[0]}" stroke="${theme.border}"/>`
      + `<text class="t ac" x="${num(x + 10)}" y="${y}" font-size="13">${esc(tag)}</text></g>`);
    x += w + 8;
  });
  return out.join('');
}

function card(project, i, theme) {
  const d = delayClasses('d');
  const nameMax = Math.floor((W - 62 - PAD) / (22 * CHAR_W));
  const name = wrapText(project.name, nameMax, 1)[0] ?? project.name;
  const desc = wrapText(project.description, Math.floor((W - PAD * 2) / (16 * CHAR_W)), 2);
  const lang = project.language;
  const langW = lang ? textWidth(lang, 14) : 0;
  const body = iconSvg('repo', PAD, 30, 22, theme.muted)
    + `<text class="t b ac a rise ${d.cls(0.2)}" x="62" y="48" font-size="22">${esc(name)}</text>`
    + desc.map((line, k) => `<text class="t m a fade ${d.cls(0.5 + k * 0.15)}" x="${PAD}" y="${88 + k * 24}" font-size="16">${esc(line)}</text>`).join('')
    + (lang
      ? `<rect class="a pop ${d.cls(0.8)}" x="${PAD}" y="137" width="12" height="12" rx="3" fill="${languageColor(lang, theme)}"/>`
        + `<text class="t" x="${PAD + 18}" y="148" font-size="14">${esc(lang)}</text>`
      : '')
    + chips(project.tags, PAD + (lang ? 18 + langW + 16 : 0), 148, theme, d);
  return {
    id: 'project',
    file: `project-${i + 1}`,
    layout: 'half',
    href: project.url,
    width: W,
    height: H,
    title: `${project.name}: ${project.description}`,
    alt: `${project.name}: ${project.description}`,
    body,
    css: d.css(),
  };
}

export function build({ config, theme }) {
  if (config.projects.length === 0) return [];
  return [heading(config.projects.length), ...config.projects.map((p, i) => card(p, i, theme))];
}
