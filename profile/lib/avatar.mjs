// The photo as a grid of brightness values. The background around the face is
// found by flood fill from the edges and becomes empty squares.

import sharp from 'sharp';
import { textCells, GLYPH_W, GLYPH_H } from './pixelfont.mjs';

export const PORTRAIT_GRID = 40;
const BG_TOLERANCE = 0.14;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Read a photo, crop it (crop = centre x, centre y and size, all as 0..1 of the photo),
 * and turn it into a portrait grid.
 */
export async function loadPortrait(file, crop = {}, grid = PORTRAIT_GRID) {
  // Turn phone photos upright (EXIF) and put transparent parts on white first.
  const { data: upright, info: meta } = await sharp(file)
    .rotate()
    .flatten({ background: '#ffffff' })
    .png()
    .toBuffer({ resolveWithObject: true });
  if (!meta.width || !meta.height) throw new Error(`Cannot read the size of ${file}`);
  const side = Math.min(meta.width, meta.height);
  const size = Math.round(clamp(crop.size ?? 1, 0.1, 1) * side);
  const left = Math.round(clamp((crop.x ?? 0.5) * meta.width - size / 2, 0, meta.width - size));
  const top = Math.round(clamp((crop.y ?? 0.5) * meta.height - size / 2, 0, meta.height - size));
  const { data, info } = await sharp(upright)
    .extract({ left, top, width: size, height: size })
    .resize(grid, grid, { fit: 'fill' })
    .toColourspace('srgb')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pixels = [];
  for (let i = 0; i < grid * grid; i += 1) {
    const o = i * info.channels;
    pixels.push([data[o], data[o + 1], data[o + 2]]);
  }
  return portraitFromPixels(pixels, grid);
}

const luminance = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.68;

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function borderIndexes(grid) {
  const out = [];
  for (let i = 0; i < grid; i += 1) {
    out.push(i, (grid - 1) * grid + i, i * grid, i * grid + grid - 1);
  }
  return [...new Set(out)];
}

function backgroundMask(pixels, grid) {
  const border = borderIndexes(grid);
  const bg = [0, 1, 2].map((k) => median(border.map((i) => pixels[i][k])));
  const mask = new Array(pixels.length).fill(false);
  const queue = border.filter((i) => distance(pixels[i], bg) < BG_TOLERANCE);
  for (const i of queue) mask[i] = true;
  while (queue.length > 0) {
    const i = queue.pop();
    const x = i % grid;
    const y = Math.floor(i / grid);
    const next = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
    for (const [nx, ny] of next) {
      if (nx < 0 || ny < 0 || nx >= grid || ny >= grid) continue;
      const j = ny * grid + nx;
      if (!mask[j] && distance(pixels[j], bg) < BG_TOLERANCE) {
        mask[j] = true;
        queue.push(j);
      }
    }
  }
  return mask;
}

/** pixels: [[r, g, b], ...] row by row -> { grid, cells: [{ x, y, bg, v }] }, v is 0..1 brightness. */
export function portraitFromPixels(pixels, grid) {
  const mask = backgroundMask(pixels, grid);
  const lum = pixels.map(luminance);
  const fg = lum.filter((_, i) => !mask[i]).sort((a, b) => a - b);
  const lo = fg.length ? fg[Math.floor(fg.length * 0.02)] : 0;
  const hi = fg.length ? fg[Math.floor(fg.length * 0.98)] : 1;
  const span = Math.max(hi - lo, 1e-6);
  const cells = lum.map((l, i) => ({
    x: i % grid,
    y: Math.floor(i / grid),
    bg: mask[i],
    v: clamp((l - lo) / span, 0, 1),
  }));
  return { grid, cells };
}

/** Without a photo: the first letter of the name, big, inside a round "face". */
export function monogramPortrait(name, grid = PORTRAIT_GRID) {
  const scale = 4;
  const letter = textCells(String(name).trim().charAt(0) || '?');
  const ox = Math.floor((grid - GLYPH_W * scale) / 2);
  const oy = Math.floor((grid - GLYPH_H * scale) / 2);
  const lit = new Set();
  for (const [x, y] of letter.cells) {
    for (let dx = 0; dx < scale; dx += 1) {
      for (let dy = 0; dy < scale; dy += 1) lit.add(`${ox + x * scale + dx},${oy + y * scale + dy}`);
    }
  }
  const c = (grid - 1) / 2;
  const cells = [];
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      const inside = Math.hypot(x - c, y - c) <= grid / 2 - 1;
      cells.push({ x, y, bg: !inside, v: lit.has(`${x},${y}`) ? 1 : 0.2 });
    }
  }
  return { grid, cells };
}
