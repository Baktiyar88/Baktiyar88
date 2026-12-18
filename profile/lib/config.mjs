// Reads profile/config.json and checks it, with clear messages for every mistake.

import { readFile } from 'node:fs/promises';
import { hasIcon } from './icons.mjs';
import { isDrawable } from './pixelfont.mjs';

// Counts of items and lengths of texts that still fit on the cards.
const LIMITS = {
  name: 9, role: 32, location: 50, date: 12, label: 12, about: 6, stack: 16, projects: 4, tags: 3, links: 6,
};
const LINK_TYPES = ['instagram', 'github', 'gitlab', 'linkedin', 'email'];
// Cards that hideCards can switch off (the header always stays).
const HIDEABLE = ['about', 'stack', 'stats', 'languages', 'streak', 'projects', 'links', 'footer'];

/** Optional GitLab account for the activity graph: { username, url }. */
function gitlabOf(raw, errors) {
  const username = str(raw?.username);
  if (!username) return null;
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,254}$/.test(username)) errors.push('gitlab.username: your GitLab username');
  const url = str(raw?.url) || 'https://gitlab.com';
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.pathname.length > 1) errors.push('gitlab.url: like https://gitlab.com');
  } catch {
    errors.push('gitlab.url: like https://gitlab.com');
  }
  return { username, url: url.replace(/\/$/, '') };
}

const isStr = (v) => typeof v === 'string';
const str = (v) => (isStr(v) ? v.trim() : '');

function fail(errors) {
  throw new Error(`profile/config.json has problems:\n- ${errors.join('\n- ')}`);
}

function checkUrl(url, where, errors) {
  if (url === '') return '';
  if (/^mailto:[^\s@]+@[^\s@]+$/.test(url)) return url;
  if (/^[^\s@:/]+@[^\s@]+\.[^\s@]+$/.test(url)) return `mailto:${url}`;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') errors.push(`${where}: use an https:// link`);
    return url;
  } catch {
    errors.push(`${where}: "${url}" is not a link`);
    return '';
  }
}

function unit(v) {
  return typeof v === 'number' && v > 0 && v <= 1;
}

/** Checks a parsed config object and returns a clean, frozen copy. */
export function normalizeConfig(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object') fail(['the file must hold one JSON object']);
  const login = str(raw.login);
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(login)) errors.push('login: your GitHub username');
  const name = str(raw.name);
  if (name.length === 0 || name.length > LIMITS.name) errors.push(`name: 1 to ${LIMITS.name} letters (use a short name or initials)`);
  else if (!isDrawable(name)) errors.push('name: only Latin letters A–Z, digits, "-" and "." can be drawn');
  const maxLen = (value, key, limit) => {
    if (value.length > limit) errors.push(`${key}: at most ${limit} characters, so it fits on the card`);
    return value;
  };
  const role = maxLen(str(raw.role), 'role', LIMITS.role);
  const location = maxLen(str(raw.location), 'location', LIMITS.location);
  const crop = raw.avatar?.crop ?? {};
  for (const k of ['x', 'y', 'size']) {
    if (crop[k] !== undefined && !unit(crop[k])) errors.push(`avatar.crop.${k}: a number from 0 to 1`);
  }
  const list = (key, max) => {
    const v = raw[key] ?? [];
    if (!Array.isArray(v)) errors.push(`${key}: must be a list`);
    else if (v.length > max) errors.push(`${key}: at most ${max} items`);
    return Array.isArray(v) ? v.slice(0, max) : [];
  };
  const about = list('about', LIMITS.about).map((a, i) => {
    if (!str(a?.message)) errors.push(`about[${i}].message is empty`);
    return { message: str(a?.message), date: maxLen(str(a?.date), `about[${i}].date`, LIMITS.date) };
  });
  const stack = list('stack', LIMITS.stack).map((t, i) => {
    if (!str(t?.name)) errors.push(`stack[${i}].name is empty`);
    const icon = str(t?.icon) || str(t?.name).toLowerCase().replace(/[^a-z0-9]/g, '');
    return { name: str(t?.name), icon: hasIcon(icon) ? icon : 'box' };
  });
  const projects = list('projects', LIMITS.projects).map((p, i) => {
    if (!str(p?.name)) errors.push(`projects[${i}].name is empty`);
    const tags = Array.isArray(p?.tags) ? p.tags.filter(isStr).map((t) => t.trim()).slice(0, LIMITS.tags) : [];
    return {
      name: str(p?.name),
      url: checkUrl(str(p?.url), `projects[${i}].url`, errors),
      description: str(p?.description),
      language: str(p?.language),
      tags,
    };
  });
  const links = list('links', LIMITS.links).map((l, i) => {
    const type = str(l?.type);
    if (!LINK_TYPES.includes(type)) errors.push(`links[${i}].type: one of ${LINK_TYPES.join(', ')}`);
    const label = maxLen(str(l?.label) || type, `links[${i}].label`, LIMITS.label);
    return { type, label, url: checkUrl(str(l?.url), `links[${i}].url`, errors) };
  });
  const exclude = Array.isArray(raw.excludeLanguages) ? raw.excludeLanguages.filter(isStr) : [];
  // Repos with copied third-party code: left out of the languages card.
  const excludeRepos = Array.isArray(raw.excludeRepos) ? raw.excludeRepos.filter(isStr).map((r) => r.trim()) : [];
  const gitlab = gitlabOf(raw.gitlab, errors);
  const hideCards = Array.isArray(raw.hideCards) ? raw.hideCards : [];
  for (const c of hideCards) {
    if (!HIDEABLE.includes(c)) errors.push(`hideCards: "${c}" is not one of ${HIDEABLE.join(', ')}`);
  }
  if (errors.length) fail(errors);
  return Object.freeze({
    login, name, role, location,
    avatar: { crop: { x: crop.x ?? 0.5, y: crop.y ?? 0.5, size: crop.size ?? 1 } },
    about, stack, projects, links, excludeLanguages: exclude, excludeRepos, gitlab, hideCards: [...hideCards],
  });
}

export async function loadConfig(file) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (err) {
    throw new Error(`Cannot read ${file}: ${err.message}`);
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    throw new Error(`profile/config.json is not valid JSON: ${err.message}`);
  }
  return normalizeConfig(raw);
}
