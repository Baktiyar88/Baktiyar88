import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeConfig } from '../profile/lib/config.mjs';
import { buildCards } from '../profile/lib/build.mjs';
import { sampleData } from '../profile/lib/sample.mjs';
import { monogramPortrait } from '../profile/lib/avatar.mjs';

// Every animated element makes the browser repaint the image on each frame.
// Thousands of them make the whole profile page lag, so each card stays small.
const MAX_ANIMATED = 150;

const animated = (svg) => [...svg.matchAll(/class="([^"]*)"/g)]
  .filter((m) => m[1].split(/\s+/).includes('a')).length;

const config = normalizeConfig(JSON.parse(await readFile(new URL('../profile/config.json', import.meta.url), 'utf8')));
const data = sampleData(config, '2026-12-17');
const cards = await buildCards({ config, data, portrait: monogramPortrait(config.name) });

test(`no card animates more than ${MAX_ANIMATED} elements`, () => {
  for (const c of cards) {
    for (const mode of ['light', 'dark']) {
      const n = animated(c[mode]);
      assert.ok(n <= MAX_ANIMATED, `${c.file}-${mode}: ${n} animated elements`);
    }
  }
});

test('a long streak still stays light', async () => {
  const busy = { ...data, calendar: { ...data.calendar, days: data.calendar.days.map((d) => ({ ...d, count: 1, level: 2 })) } };
  const [streak] = (await buildCards({ config, data: busy, portrait: monogramPortrait(config.name) })).filter((c) => c.id === 'streak');
  assert.ok(animated(streak.dark) <= MAX_ANIMATED, `streak: ${animated(streak.dark)} animated elements`);
});
