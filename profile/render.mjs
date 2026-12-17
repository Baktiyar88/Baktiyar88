// Draws every card (light and dark) into profile/cards/, checks each SVG,
// and writes README.md and a local preview page.
// Run: node profile/render.mjs

import { readFile, writeFile, mkdir, readdir, unlink, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { XMLValidator } from 'fast-xml-parser';
import { loadConfig } from './lib/config.mjs';
import { normalizeData } from './lib/data.mjs';
import { sampleData } from './lib/sample.mjs';
import { loadPortrait, monogramPortrait } from './lib/avatar.mjs';
import { buildCards } from './lib/build.mjs';
import { buildReadme, buildPreview } from './lib/readme.mjs';
import { todayIso } from './lib/dates.mjs';

const PROFILE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(PROFILE);
const CARDS_DIR = join(PROFILE, 'cards');
const DATA_FILE = join(PROFILE, 'data', 'github.json');
const PHOTOS = ['avatar.jpg', 'avatar.jpeg', 'avatar.png'].map((f) => join(PROFILE, f));
const FETCHED_PHOTO = join(PROFILE, 'data', 'avatar.png');

const exists = (file) => access(file).then(() => true, () => false);

async function loadData(config) {
  if (!(await exists(DATA_FILE))) {
    if (process.env.CI) throw new Error('No profile/data/github.json in CI: run fetch first. Sample data is not committed.');
    console.log('No profile/data/github.json yet: using sample data ("Sample data" label on the cards).');
    return sampleData(config, todayIso());
  }
  const raw = JSON.parse(await readFile(DATA_FILE, 'utf8'));
  if (raw.login && raw.login.toLowerCase() !== config.login.toLowerCase()) {
    throw new Error(`profile/data/github.json is for ${raw.login}, but config.json says ${config.login}. Run fetch again.`);
  }
  return normalizeData(raw);
}

async function loadFace(config) {
  for (const file of [...PHOTOS, FETCHED_PHOTO]) {
    if (await exists(file)) {
      console.log(`Portrait from ${file.slice(ROOT.length + 1)}`);
      return loadPortrait(file, config.avatar.crop);
    }
  }
  console.log('No photo found: drawing a monogram. Put profile/avatar.jpg or run fetch.');
  return monogramPortrait(config.name);
}

function check(card, mode) {
  const svg = card[mode];
  const result = XMLValidator.validate(svg);
  if (result !== true) throw new Error(`${card.file}-${mode}.svg is not valid: ${JSON.stringify(result.err)}`);
  if (/<script/i.test(svg)) throw new Error(`${card.file}-${mode}.svg has a script, GitHub would block it`);
}

async function writeCards(cards) {
  await mkdir(CARDS_DIR, { recursive: true });
  const keep = new Set();
  for (const card of cards) {
    for (const mode of ['light', 'dark']) {
      check(card, mode);
      const name = `${card.file}-${mode}.svg`;
      keep.add(name);
      await writeFile(join(CARDS_DIR, name), card[mode]);
    }
  }
  for (const name of await readdir(CARDS_DIR)) {
    if (name.endsWith('.svg') && !keep.has(name)) await unlink(join(CARDS_DIR, name));
  }
  return keep.size;
}

async function main() {
  const config = await loadConfig(join(PROFILE, 'config.json'));
  const data = await loadData(config);
  const portrait = await loadFace(config);
  const cards = await buildCards({ config, data, portrait });
  const count = await writeCards(cards);
  await writeFile(join(ROOT, 'README.md'), buildReadme(config, cards));
  await writeFile(join(PROFILE, 'preview.html'), buildPreview(cards));
  const kb = Math.round(cards.reduce((s, c) => s + c.light.length + c.dark.length, 0) / 1024);
  console.log(`Wrote ${count} SVG files (${kb} KB), README.md and profile/preview.html.`);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
