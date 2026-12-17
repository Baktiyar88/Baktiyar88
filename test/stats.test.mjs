import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logBlocks, streaks, percentSquares, fmtDate, fmtInt } from '../profile/lib/stats.mjs';

const day = (date, count) => ({ date, count });

test('logBlocks: zero gives no blocks, small numbers still show', () => {
  assert.equal(logBlocks(0), 0);
  assert.equal(logBlocks(1), 1);
  assert.ok(logBlocks(2) >= 1);
  assert.ok(logBlocks(10) > logBlocks(2));
  assert.ok(logBlocks(1000) > logBlocks(100));
});

test('logBlocks: capped at max', () => {
  assert.equal(logBlocks(10 ** 9, 10), 10);
  assert.equal(logBlocks(-5), 0);
  assert.equal(logBlocks(Number.NaN), 0);
});

test('streaks: longest and current with dates', () => {
  const days = [
    day('2026-12-01', 1), day('2026-12-02', 2), day('2026-12-03', 3),
    day('2026-12-04', 0),
    day('2026-12-05', 1), day('2026-12-06', 1),
  ];
  const s = streaks(days);
  assert.equal(s.total, 8);
  assert.deepEqual(s.longest, { length: 3, start: '2026-12-01', end: '2026-12-03' });
  assert.deepEqual(s.current, { length: 2, start: '2026-12-05', end: '2026-12-06' });
});

test('streaks: an empty today does not break the current streak', () => {
  const days = [day('2026-12-15', 4), day('2026-12-16', 1), day('2026-12-17', 0)];
  const s = streaks(days);
  assert.deepEqual(s.current, { length: 2, start: '2026-12-15', end: '2026-12-16' });
});

test('streaks: no contributions at all', () => {
  const s = streaks([day('2026-12-16', 0), day('2026-12-17', 0)]);
  assert.equal(s.total, 0);
  assert.equal(s.longest.length, 0);
  assert.equal(s.current.length, 0);
  assert.equal(streaks([]).total, 0);
});

test('percentSquares: always 100 squares, top items plus Other', () => {
  const langs = [
    { name: 'TypeScript', size: 500 }, { name: 'Python', size: 300 },
    { name: 'Go', size: 100 }, { name: 'Java', size: 50 },
    { name: 'C#', size: 30 }, { name: 'Shell', size: 20 },
  ];
  const items = percentSquares(langs, 4);
  assert.equal(items.reduce((a, b) => a + b.squares, 0), 100);
  assert.deepEqual(items.map((i) => i.name), ['TypeScript', 'Python', 'Go', 'Java', 'Other']);
  assert.equal(items[0].squares, 50);
  assert.equal(items[4].squares, 5);
});

test('percentSquares: merges duplicates, drops zero sizes, empty input', () => {
  const items = percentSquares([
    { name: 'Go', size: 1 }, { name: 'Go', size: 1 }, { name: 'Rust', size: 0 },
  ]);
  assert.deepEqual(items.map((i) => [i.name, i.squares]), [['Go', 100]]);
  assert.deepEqual(percentSquares([]), []);
});

test('percentSquares: rounding keeps the total at exactly 100', () => {
  const items = percentSquares([{ name: 'A', size: 1 }, { name: 'B', size: 1 }, { name: 'C', size: 1 }]);
  assert.equal(items.reduce((a, b) => a + b.squares, 0), 100);
});

test('fmtDate and fmtInt', () => {
  assert.equal(fmtDate('2026-03-05'), 'Mar 5');
  assert.equal(fmtDate('2026-03-05', true), 'Mar 5, 2026');
  assert.equal(fmtInt(1234567), '1,234,567');
  assert.equal(fmtInt(7), '7');
});
