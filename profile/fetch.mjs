// Gets the public GitHub data for the cards.
// 1. The avatar (no token needed), unless profile/avatar.jpg is there.
// 2. With GITHUB_TOKEN: contributions, commits, PRs, issues, stars, repos, followers, languages.
// 3. If config.json has gitlab.username: GitLab's public activity calendar (counts per day, no token).
// Saves to profile/data/. Run: node profile/fetch.mjs

import { writeFile, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadConfig } from './lib/config.mjs';
import { parseGitlabCalendar, mergeCalendar } from './lib/gitlab.mjs';

const PROFILE = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PROFILE, 'data');
const API = 'https://api.github.com/graphql';
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 30_000;
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

const exists = (file) => access(file).then(() => true, () => false);

async function fetchAvatar(login) {
  const own = ['avatar.jpg', 'avatar.jpeg', 'avatar.png'].map((f) => join(PROFILE, f));
  for (const f of own) if (await exists(f)) return console.log(`Using your own photo: ${f.slice(PROFILE.length + 1)}`);
  const res = await fetch(`https://github.com/${encodeURIComponent(login)}.png?size=460`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.startsWith('image/')) throw new Error(`Could not download the GitHub avatar (HTTP ${res.status}, ${type})`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_AVATAR_BYTES) throw new Error('The GitHub avatar is too big');
  await writeFile(join(DATA_DIR, 'avatar.png'), bytes);
  console.log(`Saved the GitHub avatar (${Math.round(bytes.length / 1024)} KB)`);
}

async function fetchGitlabCalendar({ url, username }) {
  const res = await fetch(`${url}/users/${encodeURIComponent(username)}/calendar.json`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Could not read the GitLab calendar (HTTP ${res.status})`);
  return parseGitlabCalendar(await res.json());
}

/** Adds GitLab days to the GitHub graph. An empty calendar changes nothing. */
async function withGitlab(data, gitlab) {
  const calendar = await fetchGitlabCalendar(gitlab);
  const merged = mergeCalendar(data.calendar.days, calendar);
  if (merged.extra === 0) {
    console.log('GitLab calendar is empty. To show it, turn on "Include private contributions on my profile" in GitLab.');
    return data;
  }
  console.log(`Added ${merged.extra} GitLab contributions.`);
  return {
    ...data,
    calendar: { total: merged.total, days: merged.days, sources: ['GitHub', 'GitLab'] },
    stats: { ...data.stats, gitlab: merged.extra },
  };
}

async function graphql(token, query, variables) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`GitHub API answered HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`GitHub API error: ${json.errors.map((e) => e.message).join('; ')}`);
  if (!json.data?.user) throw new Error('GitHub API returned no user. Check the login in config.json.');
  return json.data.user;
}

const PROFILE_QUERY = `query($login:String!){user(login:$login){
  login createdAt
  followers{totalCount} pullRequests{totalCount} issues{totalCount}
  repositories(ownerAffiliations:OWNER,privacy:PUBLIC){totalCount}
  contributionsCollection{contributionCalendar{totalContributions
    weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;

const REPOS_QUERY = `query($login:String!,$after:String){user(login:$login){
  repositories(first:100,after:$after,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){
    pageInfo{hasNextPage endCursor}
    nodes{stargazerCount languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}`;

const COMMITS_QUERY = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){
  contributionsCollection(from:$from,to:$to){totalCommitContributions}}}`;

async function reposAndLanguages(token, login) {
  let after = null;
  let stars = 0;
  const sizes = new Map();
  for (let page = 0; page < 20; page += 1) {
    const { repositories: r } = await graphql(token, REPOS_QUERY, { login, after });
    for (const repo of r.nodes) {
      stars += repo.stargazerCount;
      for (const { size, node } of repo.languages.edges) {
        const prev = sizes.get(node.name);
        sizes.set(node.name, { name: node.name, color: node.color, size: (prev?.size ?? 0) + size });
      }
    }
    if (!r.pageInfo.hasNextPage) break;
    after = r.pageInfo.endCursor;
  }
  return { stars, languages: [...sizes.values()].sort((a, b) => b.size - a.size) };
}

/** All-time commits: one query per calendar year since the account was made. */
async function allCommits(token, login, createdAt) {
  const now = new Date();
  let total = 0;
  for (let year = new Date(createdAt).getUTCFullYear(); year <= now.getUTCFullYear(); year += 1) {
    const from = new Date(Math.max(Date.UTC(year, 0, 1), Date.parse(createdAt))).toISOString();
    const to = new Date(Math.min(Date.UTC(year + 1, 0, 1) - 1, now.getTime())).toISOString();
    const user = await graphql(token, COMMITS_QUERY, { login, from, to });
    total += user.contributionsCollection.totalCommitContributions;
  }
  return total;
}

async function fetchStats(token, login) {
  const user = await graphql(token, PROFILE_QUERY, { login });
  const calendar = user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({
    date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0,
  }));
  const { stars, languages } = await reposAndLanguages(token, login);
  return {
    fetchedAt: new Date().toISOString(),
    login: user.login,
    calendar: { total: calendar.totalContributions, days },
    stats: {
      commits: await allCommits(token, login, user.createdAt),
      prs: user.pullRequests.totalCount,
      issues: user.issues.totalCount,
      stars,
      repos: user.repositories.totalCount,
      followers: user.followers.totalCount,
    },
    languages,
  };
}

async function main() {
  const config = await loadConfig(join(PROFILE, 'config.json'));
  await mkdir(DATA_DIR, { recursive: true });
  await fetchAvatar(config.login);
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    // In GitHub Actions sample data must never replace real cards.
    if (process.env.CI) throw new Error('GITHUB_TOKEN is missing in CI: stopping so sample data is not committed.');
    console.log('No GITHUB_TOKEN: skipped GitHub numbers. The cards will show sample data.');
    return;
  }
  const github = await fetchStats(token, config.login);
  const data = config.gitlab ? await withGitlab(github, config.gitlab) : github;
  await writeFile(join(DATA_DIR, 'github.json'), `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Saved profile/data/github.json: ${data.calendar.total} contributions, ${data.stats.commits} commits.`);
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
