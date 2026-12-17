import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textCells, GLYPH_W, GLYPH_H } from '../profile/lib/pixelfont.mjs';
import { shortHash } from '../profile/lib/hash.mjs';
import { THEMES, ramp } from '../profile/lib/palette.mjs';
import { esc, wrapText } from '../profile/lib/svg.mjs';

test('pixel font: 5x7 glyphs with one column gap', () => {
  assert.equal(GLYPH_W, 5);
  assert.equal(GLYPH_H, 7);
  const t = textCells('BAKTIYAR');
  assert.equal(t.width, 8 * 5 + 7);
  assert.equal(t.height, 7);
  assert.ok(t.cells.length > 40);
  for (const [x, y] of t.cells) {
    assert.ok(x >= 0 && x < t.width && y >= 0 && y < 7);
  }
});

test('pixel font: lower case is drawn as upper case, unknown chars are blank', () => {
  assert.deepEqual(textCells('ab').cells, textCells('AB').cells);
  assert.equal(textCells('%').cells.length, 0);
});

test('shortHash: 7 hex chars and stable', () => {
  const h = shortHash('feat: something');
  assert.match(h, /^[0-9a-f]{7}$/);
  assert.equal(h, shortHash('feat: something'));
  assert.notEqual(h, shortHash('feat: other'));
});

test('palette: both themes have 5 contribution levels', () => {
  for (const t of Object.values(THEMES)) {
    assert.equal(t.levels.length, 5);
    for (const c of [...t.levels, t.bg, t.border, t.text, t.muted]) assert.match(c, /^#[0-9a-f]{6}$/i);
  }
});

test('ramp: 7 shades from empty to full', () => {
  const r = ramp(THEMES.light.levels, 7);
  assert.equal(r.length, 7);
  assert.equal(r[0].toLowerCase(), THEMES.light.levels[0].toLowerCase());
  assert.equal(r[6].toLowerCase(), THEMES.light.levels[4].toLowerCase());
  for (const c of r) assert.match(c, /^#[0-9a-f]{6}$/i);
});

test('esc: XML special characters', () => {
  assert.equal(esc(`a<b>&"c'`), 'a&lt;b&gt;&amp;&quot;c&apos;');
});

test('wrapText: splits by words within a width', () => {
  const lines = wrapText('one two three four five six', 10, 2);
  assert.ok(lines.length <= 2);
  for (const l of lines) assert.ok(l.length <= 10);
  assert.ok(lines[lines.length - 1].endsWith('…'));
  assert.deepEqual(wrapText('short', 10, 2), ['short']);
});
