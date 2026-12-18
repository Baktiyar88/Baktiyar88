import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { XMLValidator } from 'fast-xml-parser';
import { buildCards } from '../profile/lib/build.mjs';
import { buildReadme } from '../profile/lib/readme.mjs';
import { sampleData } from '../profile/lib/sample.mjs';
import { monogramPortrait } from '../profile/lib/avatar.mjs';

const config = JSON.parse(await readFile(new URL('../profile/config.json', import.meta.url), 'utf8'));
const data = sampleData(config, '2026-12-17');
const portrait = monogramPortrait(config.name);
const cards = await buildCards({ config, data, portrait });

test('every card that is not hidden exists in light and dark', () => {
  const ids = new Set(cards.map((c) => c.id));
  const hidden = new Set(config.hideCards ?? []);
  for (const id of ['header', 'about', 'stack', 'stats', 'languages', 'streak', 'projects', 'footer']) {
    if (!hidden.has(id)) assert.ok(ids.has(id), `missing ${id}`);
  }
  for (const c of cards) {
    assert.ok(c.light && c.dark, `${c.id} needs two themes`);
  }
});

test('every SVG is valid XML and follows GitHub image rules', () => {
  for (const c of cards) {
    for (const mode of ['light', 'dark']) {
      const svg = c[mode];
      const name = `${c.file}-${mode}`;
      assert.equal(XMLValidator.validate(svg), true, `${name} is not valid XML`);
      assert.ok(svg.startsWith('<svg'), `${name} must start with <svg>`);
      assert.doesNotMatch(svg, /<script/i, `${name} has a script`);
      assert.doesNotMatch(svg, /\son\w+=/i, `${name} has an event handler`);
      assert.doesNotMatch(svg, /(href|src)="(?!#)/i, `${name} links to an outside file`);
      assert.doesNotMatch(svg, /url\((?!#|data:)/i, `${name} loads an outside url()`);
      assert.match(svg, /<title[^>]*>[^<]+<\/title>/, `${name} needs a title`);
      assert.match(svg, /prefers-reduced-motion/, `${name} must respect reduced motion`);
      assert.ok(svg.length < 900_000, `${name} is too big: ${svg.length}`);
    }
  }
});

test('sample data is labelled, real data is not', async () => {
  const stats = cards.find((c) => c.id === 'stats');
  assert.match(stats.light, /Sample data/);
  const real = await buildCards({ config, data: { ...data, sample: false }, portrait });
  assert.doesNotMatch(real.find((c) => c.id === 'stats').light, /Sample data/);
});

test('links without a url are skipped', () => {
  const links = cards.filter((c) => c.id === 'link');
  const filled = config.links.filter((l) => l.url);
  assert.equal(links.length, filled.length);
});

test('README uses <picture> with dark source and alt text', () => {
  const md = buildReadme(config, cards);
  assert.match(md, /<picture>/);
  assert.match(md, /prefers-color-scheme: dark/);
  for (const c of cards) assert.ok(md.includes(`profile/cards/${c.file}-light.svg`), `README misses ${c.file}`);
  const imgs = md.match(/<img [^>]+>/g) ?? [];
  assert.ok(imgs.length >= cards.length);
  for (const img of imgs) assert.match(img, /alt="[^"]+"/);
});
