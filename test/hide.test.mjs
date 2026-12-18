import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeConfig } from '../profile/lib/config.mjs';
import { buildCards } from '../profile/lib/build.mjs';
import { buildReadme } from '../profile/lib/readme.mjs';
import { sampleData } from '../profile/lib/sample.mjs';
import { monogramPortrait } from '../profile/lib/avatar.mjs';

const base = JSON.parse(await readFile(new URL('../profile/config.json', import.meta.url), 'utf8'));
const build = (config) => buildCards({ config, data: sampleData(config, '2026-12-17'), portrait: monogramPortrait('B') });

test('config: hideCards takes known card ids only', () => {
  assert.deepEqual(normalizeConfig({ ...base, hideCards: ['languages'] }).hideCards, ['languages']);
  assert.deepEqual(normalizeConfig({ ...base, hideCards: undefined }).hideCards, []);
  assert.throws(() => normalizeConfig({ ...base, hideCards: ['nope'] }), /hideCards/);
});

test('hidden languages: no languages card, stats takes the full width', async () => {
  const cards = await build(normalizeConfig({ ...base, hideCards: ['languages'] }));
  assert.equal(cards.find((c) => c.id === 'languages'), undefined);
  const stats = cards.find((c) => c.id === 'stats');
  assert.equal(stats.layout, 'full');
  assert.match(stats.light, /width="1280"/);
  const md = buildReadme(normalizeConfig(base), cards);
  assert.doesNotMatch(md, /languages-light\.svg/);
  assert.match(md, /stats-light\.svg" width="100%"/);
});

test('stats: zero values get no tower, real ones keep theirs', async () => {
  const config = normalizeConfig(base);
  const s = sampleData(config, '2026-12-17');
  const data = { ...s, stats: { commits: 123, prs: 0, issues: 0, stars: 0, repos: 17, followers: 2, gitlab: 1915 } };
  const [stats] = (await buildCards({ config, data, portrait: monogramPortrait('B') })).filter((c) => c.id === 'stats');
  for (const label of ['commits', 'repos', 'GitLab']) assert.match(stats.dark, new RegExp(`>${label}<`));
  for (const label of ['PRs', 'issues', 'stars']) assert.doesNotMatch(stats.dark, new RegExp(`>${label}<`));
  assert.doesNotMatch(stats.alt, /\b0 /);
});

test('stats: with nothing at all, every tower is still drawn', async () => {
  const config = normalizeConfig(base);
  const s = sampleData(config, '2026-12-17');
  const data = { ...s, stats: { commits: 0, prs: 0, issues: 0, stars: 0, repos: 0, followers: 0 } };
  const [stats] = (await buildCards({ config, data, portrait: monogramPortrait('B') })).filter((c) => c.id === 'stats');
  assert.match(stats.dark, />PRs</);
});

test('languages shown: stats and languages stay a half-width pair', async () => {
  const cards = await build(normalizeConfig({ ...base, hideCards: [] }));
  assert.equal(cards.find((c) => c.id === 'stats').layout, 'half');
  assert.ok(cards.find((c) => c.id === 'languages'));
});
