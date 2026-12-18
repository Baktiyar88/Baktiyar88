// Language sizes summed over repos, as GitHub's GraphQL returns them.
// Repos listed in excludeRepos (copied third-party code) are left out.

/** repos: [{ name, languages: { edges: [{ size, node: { name, color } }] } }] -> [{ name, color, size }] */
export function sumLanguages(repos, excludeRepos) {
  const skip = new Set(excludeRepos.map((r) => r.toLowerCase()));
  const sizes = new Map();
  for (const repo of repos) {
    if (skip.has(String(repo.name).toLowerCase())) continue;
    for (const { size, node } of repo.languages?.edges ?? []) {
      const prev = sizes.get(node.name);
      sizes.set(node.name, { name: node.name, color: node.color, size: (prev?.size ?? 0) + size });
    }
  }
  return [...sizes.values()].sort((a, b) => b.size - a.size);
}
