// Stats: commits, PRs, issues, stars and repos as towers of blocks that drop in.
// With GitLab data there is one more tower: GitLab contributions in the last year.

import { logBlocks, fmtInt } from '../stats.mjs';
import { num, delayClasses, prompt } from '../svg.mjs';

const W = 630;
const H = 320;
const PAD = 32;
const BOTTOM = 262;
const BLOCK = { w: 44, h: 14, gap: 3 };
const MAX_BLOCKS = 10;
const GITHUB_ITEMS = [
  ['commits', 'commits'], ['prs', 'PRs'], ['issues', 'issues'], ['stars', 'stars'], ['repos', 'repos'],
];
const GITLAB_ITEM = ['gitlab', 'GitLab'];

export function build({ data, theme }) {
  const d = delayClasses('d');
  const ITEMS = Number.isInteger(data.stats.gitlab) ? [...GITHUB_ITEMS, GITLAB_ITEM] : GITHUB_ITEMS;
  const colW = (W - PAD * 2) / ITEMS.length;
  const values = ITEMS.map(([key]) => data.stats[key] ?? 0);
  const towers = ITEMS.map(([, label], c) => {
    const value = values[c];
    const blocks = logBlocks(value, MAX_BLOCKS);
    const cx = PAD + colW * c + colW / 2;
    const start = 0.3 + c * 0.25;
    const parts = [];
    for (let j = 0; j < blocks; j += 1) {
      const y = BOTTOM - (j + 1) * (BLOCK.h + BLOCK.gap) + BLOCK.gap;
      const level = 1 + Math.floor((j * 4) / MAX_BLOCKS);
      parts.push(`<rect class="a drop ${d.cls(start + j * 0.07)}" x="${num(cx - BLOCK.w / 2)}" y="${y}" width="${BLOCK.w}" height="${BLOCK.h}" rx="3" fill="${theme.levels[level]}"/>`);
    }
    if (blocks === 0) {
      parts.push(`<rect x="${num(cx - BLOCK.w / 2)}" y="${BOTTOM - BLOCK.h}" width="${BLOCK.w}" height="${BLOCK.h}" rx="3" fill="${theme.levels[0]}"/>`);
    }
    const top = BOTTOM - Math.max(1, blocks) * (BLOCK.h + BLOCK.gap);
    const after = start + blocks * 0.07 + 0.1;
    parts.push(`<text class="t b a fade ${d.cls(after)}" x="${num(cx)}" y="${top - 6}" font-size="20" text-anchor="middle">${fmtInt(value)}</text>`);
    parts.push(`<text class="t m" x="${num(cx)}" y="292" font-size="14" text-anchor="middle">${label}</text>`);
    return parts.join('');
  });
  return {
    id: 'stats',
    file: 'stats',
    layout: 'half',
    width: W,
    height: H,
    title: ITEMS.length > GITHUB_ITEMS.length ? 'GitHub and GitLab stats' : 'GitHub stats',
    alt: `Stats: ${ITEMS.map(([key, label], i) => `${fmtInt(values[i])} ${key === 'gitlab' ? 'GitLab contributions in the last year' : label}`).join(', ')}`,
    body: prompt(PAD, 46, 'gh api graphql') + towers.join(''),
    css: d.css(),
    sample: data.sample,
  };
}
