import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { sumLanguages } from '../profile/lib/languages.mjs';
import { normalizeConfig } from '../profile/lib/config.mjs';

const repo = (name, langs) => ({
  name,
  languages: { edges: Object.entries(langs).map(([lang, size]) => ({ size, node: { name: lang, color: '#000000' } })) },
});

test('sumLanguages: adds sizes across repos, biggest first', () => {
  const out = sumLanguages([repo('a', { Go: 10, Python: 5 }), repo('b', { Python: 20 })], []);
  assert.deepEqual(out.map((l) => [l.name, l.size]), [['Python', 25], ['Go', 10]]);
});

test('sumLanguages: repos with copied third-party code are skipped, any letter case', () => {
  const out = sumLanguages(
    [repo('CognitionChase', { 'C#': 4_000_000 }), repo('lem-in', { Go: 20 }), repo('openweb-assistant', { Svelte: 9 })],
    ['cognitionchase', 'openweb-assistant'],
  );
  assert.deepEqual(out.map((l) => l.name), ['Go']);
});

test('sumLanguages: empty input', () => {
  assert.deepEqual(sumLanguages([], []), []);
});

test('config: excludeRepos is a list of repo names', async () => {
  const base = JSON.parse(await readFile(new URL('../profile/config.json', import.meta.url), 'utf8'));
  assert.deepEqual(normalizeConfig({ ...base, excludeRepos: ['CognitionChase', 7] }).excludeRepos, ['CognitionChase']);
  assert.deepEqual(normalizeConfig({ ...base, excludeRepos: undefined }).excludeRepos, []);
});
