import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseGitlabCalendar, mergeCalendar } from '../profile/lib/gitlab.mjs';
import { normalizeConfig } from '../profile/lib/config.mjs';
import { normalizeData } from '../profile/lib/data.mjs';
import { buildCards } from '../profile/lib/build.mjs';
import { sampleData } from '../profile/lib/sample.mjs';
import { monogramPortrait } from '../profile/lib/avatar.mjs';

const days = [
  { date: '2026-12-15', count: 1, level: 1 },
  { date: '2026-12-16', count: 0, level: 0 },
  { date: '2026-12-17', count: 2, level: 4 },
];

test('parseGitlabCalendar: keeps valid days, refuses junk', () => {
  assert.deepEqual(parseGitlabCalendar({ '2026-12-16': 5, '2026-12-17': 1 }), { '2026-12-16': 5, '2026-12-17': 1 });
  assert.deepEqual(parseGitlabCalendar({}), {});
  assert.throws(() => parseGitlabCalendar([]), /calendar/);
  assert.throws(() => parseGitlabCalendar({ 'not-a-date': 1 }), /calendar/);
  assert.throws(() => parseGitlabCalendar({ '2026-12-16': -1 }), /calendar/);
});

test('mergeCalendar: adds GitLab counts per day and recounts levels', () => {
  const merged = mergeCalendar(days, { '2026-12-16': 4, '2026-12-17': 1, '2020-01-01': 99 });
  assert.deepEqual(merged.days.map((d) => d.count), [1, 4, 3]);
  assert.equal(merged.total, 8);
  assert.equal(merged.extra, 5);
  for (const d of merged.days) assert.ok(d.level >= (d.count > 0 ? 1 : 0) && d.level <= 4);
  assert.equal(merged.days.find((d) => d.count === 0), undefined);
  assert.equal(days[1].count, 0, 'input must not change');
});

const base = JSON.parse(await readFile(new URL('../profile/config.json', import.meta.url), 'utf8'));

test('config: gitlab username and gitlab link are accepted, bad ones refused', () => {
  const c = normalizeConfig({ ...base, gitlab: { username: 'Baktiyar88' } });
  assert.equal(c.gitlab.username, 'Baktiyar88');
  assert.equal(c.gitlab.url, 'https://gitlab.com');
  assert.equal(normalizeConfig({ ...base, gitlab: undefined }).gitlab, null);
  assert.throws(() => normalizeConfig({ ...base, gitlab: { username: 'a b' } }), /gitlab/);
  assert.throws(() => normalizeConfig({ ...base, gitlab: { username: 'x', url: 'http://gitlab.com' } }), /gitlab/);
});

test('data: sources and gitlab stat pass validation', () => {
  const raw = {
    login: 'Baktiyar88',
    calendar: { days, sources: ['GitHub', 'GitLab'] },
    stats: { commits: 1, prs: 0, issues: 0, stars: 0, repos: 1, followers: 0, gitlab: 12 },
    languages: [],
  };
  const d = normalizeData(raw);
  assert.deepEqual(d.calendar.sources, ['GitHub', 'GitLab']);
  assert.equal(d.stats.gitlab, 12);
});

test('cards: GitLab shows up on the streak and stats cards only when present', async () => {
  const config = normalizeConfig(base);
  const plain = sampleData(config, '2026-12-17');
  const withGitlab = { ...plain, calendar: { ...plain.calendar, sources: ['GitHub', 'GitLab'] }, stats: { ...plain.stats, gitlab: 321 } };
  const portrait = monogramPortrait(config.name);
  const a = await buildCards({ config, data: plain, portrait });
  const b = await buildCards({ config, data: withGitlab, portrait });
  const card = (cards, id) => cards.find((c) => c.id === id).light;
  assert.doesNotMatch(card(a, 'streak'), /GitLab/);
  assert.match(card(b, 'streak'), /GitHub \+ GitLab/);
  assert.doesNotMatch(card(a, 'stats'), />GitLab</);
  assert.match(card(b, 'stats'), />GitLab</);
  assert.match(card(b, 'stats'), />321</);
});
