// Builds every card in both themes. No file I/O: render.mjs writes the results.

import { THEMES } from './palette.mjs';
import { frame, collectText } from './svg.mjs';
import { fontCss } from './font.mjs';
import * as header from './cards/header.mjs';
import * as about from './cards/about.mjs';
import * as stack from './cards/stack.mjs';
import * as stats from './cards/stats.mjs';
import * as languages from './cards/languages.mjs';
import * as streak from './cards/streak.mjs';
import * as projects from './cards/projects.mjs';
import * as links from './cards/links.mjs';
import * as footer from './cards/footer.mjs';

// README order. The names are what config.json's hideCards refers to.
const CARDS = Object.entries({ header, about, stack, stats, languages, streak, projects, links, footer });
export const CARD_NAMES = CARDS.map(([name]) => name);

const asList = (x) => (Array.isArray(x) ? x : [x]);

async function toSvg(spec, theme) {
  // Letters are taken from the whole card, badge included, so nothing falls back to another font.
  const draft = frame({ ...spec, theme });
  const fonts = await fontCss(collectText(draft));
  return frame({ ...spec, theme, fontCss: fonts });
}

/**
 * Every card as { id, file, layout, href, alt, light, dark }, in README order.
 * `light` and `dark` are finished SVG documents.
 */
export async function buildCards({ config, data, portrait }) {
  const out = [];
  const hidden = new Set(config.hideCards ?? []);
  for (const [name, mod] of CARDS) {
    if (hidden.has(name)) continue;
    const ctx = { config, data, portrait };
    const light = asList(mod.build({ ...ctx, theme: THEMES.light }));
    const dark = asList(mod.build({ ...ctx, theme: THEMES.dark }));
    for (let i = 0; i < light.length; i += 1) {
      const spec = light[i];
      out.push({
        id: spec.id,
        file: spec.file,
        layout: spec.layout,
        href: spec.href,
        alt: spec.alt,
        light: await toSvg(spec, THEMES.light),
        dark: await toSvg(dark[i], THEMES.dark),
      });
    }
  }
  return out;
}
