// JetBrains Mono inside each SVG as base64, cut down to the letters the card uses.

import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const FONT_DIR = join(dirname(require.resolve('jetbrains-mono/package.json')), 'fonts', 'webfonts');
const FILES = { 400: 'JetBrainsMonoNL-Regular.woff2', 700: 'JetBrainsMonoNL-Bold.woff2' };

const sources = new Map();
const subsets = new Map();

async function source(file) {
  if (!sources.has(file)) sources.set(file, readFile(join(FONT_DIR, file)));
  return sources.get(file);
}

/** @font-face rules (family "JBM") with only the characters in `text`. */
export async function fontCss(text) {
  const chars = [...new Set([...String(text), ' '])].sort().join('');
  if (!subsets.has(chars)) subsets.set(chars, makeCss(chars));
  return subsets.get(chars);
}

async function makeCss(chars) {
  const rules = await Promise.all(Object.entries(FILES).map(async ([weight, file]) => {
    const cut = await subsetFont(await source(file), chars, { targetFormat: 'woff2' });
    return `@font-face{font-family:JBM;font-weight:${weight};src:url(data:font/woff2;base64,${cut.toString('base64')}) format("woff2")}`;
  }));
  return rules.join('');
}
