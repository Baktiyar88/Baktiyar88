import { createHash } from 'node:crypto';

/** Short git-like hash made from the text itself, so it never changes by chance. */
export function shortHash(text) {
  return createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

/** Small seeded random generator (mulberry32), so renders are repeatable. */
export function seededRandom(seedText) {
  let a = parseInt(shortHash(seedText), 16) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
