import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeConfig } from '../profile/lib/config.mjs';
import { normalizeData } from '../profile/lib/data.mjs';
import { hasIcon } from '../profile/lib/icons.mjs';
import { languageColor, THEMES, accent } from '../profile/lib/palette.mjs';
import { isDrawable } from '../profile/lib/pixelfont.mjs';

const base = JSON.parse(await readFile(new URL('../profile/config.json', import.meta.url), 'utf8'));
const withConfig = (patch) => normalizeConfig({ ...base, ...patch });

test('config.json as shipped is valid', () => {
  const c = normalizeConfig(base);
  assert.equal(c.login, 'Baktiyar88');
  assert.equal(c.stack.length, 16);
});

test('name must be drawable by the pixel font', () => {
  assert.equal(isDrawable('Baktiyar'), true);
  assert.equal(isDrawable('Бактияр'), false);
  assert.throws(() => withConfig({ name: 'Бактияр' }), /name/);
});

test('long texts that would overflow the cards are refused', () => {
  assert.throws(() => withConfig({ role: 'x'.repeat(40) }), /role/);
  assert.throws(() => withConfig({ location: 'x'.repeat(80) }), /location/);
  assert.throws(() => withConfig({ links: [{ type: 'github', label: 'x'.repeat(20), url: 'https://github.com/a' }] }), /label/);
  assert.throws(() => withConfig({ about: [{ message: 'feat: x', date: 'x'.repeat(20) }] }), /date/);
});

test('a plain email becomes a mailto link, http is refused', () => {
  const c = withConfig({ links: [{ type: 'email', label: 'Email', url: 'me@example.com' }] });
  assert.equal(c.links[0].url, 'mailto:me@example.com');
  assert.throws(() => withConfig({ links: [{ type: 'github', label: 'GitHub', url: 'http://github.com/a' }] }), /https/);
});

test('names like "constructor" are not treated as icons or colours', () => {
  assert.equal(hasIcon('constructor'), false);
  assert.equal(hasIcon('toString'), false);
  assert.equal(languageColor('constructor', THEMES.dark), accent(THEMES.dark));
});

const goodData = () => ({
  login: 'Baktiyar88',
  calendar: { days: [
    { date: '2026-12-15', count: 1, level: 1 },
    { date: '2026-12-16', count: 0, level: 0 },
    { date: '2026-12-17', count: 3, level: 4 },
  ] },
  stats: { commits: 1, prs: 0, issues: 0, stars: 0, repos: 1, followers: 0 },
  languages: [{ name: 'Go', size: 10, color: '#00add8' }],
});

test('fetched data: good data passes, total is counted', () => {
  const d = normalizeData(goodData());
  assert.equal(d.sample, false);
  assert.equal(d.calendar.total, 4);
});

test('fetched data: a gap between days is refused', () => {
  const raw = goodData();
  raw.calendar.days.splice(1, 1);
  assert.throws(() => normalizeData(raw), /gap/);
});

test('fetched data: broken stats are refused', () => {
  const raw = goodData();
  raw.stats.stars = -1;
  assert.throws(() => normalizeData(raw), /stars/);
});
