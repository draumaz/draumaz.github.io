// Fetches repository and release data for every app and landing-page repo
// from the GitHub API and writes content/releases.json, which build.mjs reads.
// Run with `npm run sync`.
//
// Owner repo lists are batch-fetched first to keep API usage low (~26 requests
// total). Set GITHUB_TOKEN (any token with public read access) for a higher limit.
import { writeFileSync } from "node:fs";
import { loadApps, loadLandingRepos, latestReleaseOf, loadReleases, releasesFile } from "./lib.mjs";

const KEEP = 6; // releases kept per app page: the latest plus a few older ones

const baseHeaders = {
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "app-portal-sync",
};
if (process.env.GITHUB_TOKEN) baseHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(path, accept = "application/vnd.github+json") {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { ...baseHeaders, Accept: accept },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET ${path}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const apps = loadApps();
const landingRepos = loadLandingRepos();
const allRepoNames = new Set([...apps.map((a) => a.repo), ...landingRepos]);

// Batch-fetch owner repo lists so we avoid one /repos/:owner/:repo call per project.
const repoMap = new Map();
const owners = new Set([...allRepoNames].map((r) => r.split("/")[0]).filter(Boolean));
for (const owner of owners) {
  const wanted = new Set([...allRepoNames].filter((r) => r.split("/")[0].toLowerCase() === owner.toLowerCase()).map((r) => r.toLowerCase()));
  for (let page = 1; page <= 5; page++) {
    try {
      const list = await get(`/users/${owner}/repos?type=owner&sort=pushed&per_page=100&page=${page}`);
      if (!Array.isArray(list) || !list.length) break;
      for (const r of list) {
        if (r?.full_name) {
          const key = r.full_name.toLowerCase();
          repoMap.set(key, r);
          wanted.delete(key);
        }
      }
      if (list.length < 100 || wanted.size === 0) break;
    } catch (e) {
      console.warn(`Batch repo fetch for ${owner} (page ${page}) failed: ${e.message}`);
      break;
    }
  }
}

async function fetchRepo(repoName) {
  return repoMap.get(repoName.toLowerCase()) ?? get(`/repos/${repoName}`);
}

const previous = loadReleases();
const result = { fetchedAt: new Date().toISOString(), apps: {}, repos: {} };
let failed = 0;

for (const app of apps) {
  try {
    const [repo, releases] = await Promise.all([
      fetchRepo(app.repo),
      get(`/repos/${app.repo}/releases?per_page=${KEEP + 4}`, "application/vnd.github.full+json"),
    ]);
    if (!repo) throw new Error(`repository ${app.repo} not found (private, renamed or deleted?)`);
    const cleanedReleases = (releases ?? [])
      .filter((r) => !r.draft)
      .slice(0, KEEP)
      .map((r) => ({
        tag: r.tag_name,
        name: r.name || r.tag_name,
        date: r.published_at,
        prerelease: r.prerelease,
        url: r.html_url,
        bodyHtml: r.body_html ?? "",
        assets: r.assets.map((a) => ({
          name: a.name,
          size: a.size,
          url: a.browser_download_url,
          digest: a.digest ?? null,
        })),
      }));
    result.apps[app.slug] = {
      repo: {
        description: repo.description,
        license: repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? repo.license.spdx_id : null,
        defaultBranch: repo.default_branch,
        pushedAt: repo.pushed_at,
        stars: repo.stargazers_count,
      },
      releases: cleanedReleases,
    };
    const latest = latestReleaseOf(cleanedReleases);
    result.repos[app.repo] = {
      pushedAt: repo.pushed_at,
      latestRelease: latest ? { tag: latest.tag, date: latest.date, url: latest.url } : null,
    };
    const first = cleanedReleases[0];
    console.log(`${app.slug.padEnd(28)} ${first ? `${first.tag} (${first.assets.length} files)` : "no releases"}`);
  } catch (e) {
    failed++;
    console.error(`${app.slug.padEnd(28)} FAILED: ${e.message}`);
    // Keep the last good data rather than dropping the app's downloads.
    if (previous.apps[app.slug]) result.apps[app.slug] = previous.apps[app.slug];
    if (previous.repos[app.repo]) result.repos[app.repo] = previous.repos[app.repo];
  }
}

for (const repoName of landingRepos) {
  if (repoName in result.repos) continue;
  try {
    const [repo, releases] = await Promise.all([
      fetchRepo(repoName),
      get(`/repos/${repoName}/releases?per_page=10`),
    ]);
    if (!repo) throw new Error(`repository ${repoName} not found (private, renamed or deleted?)`);
    const latest = latestReleaseOf((releases ?? []).filter((r) => !r.draft));
    result.repos[repoName] = {
      pushedAt: repo.pushed_at,
      latestRelease: latest ? { tag: latest.tag_name, date: latest.published_at, url: latest.html_url } : null,
    };
    console.log(`${repoName.padEnd(28)} ${latest ? latest.tag_name : "no releases"}`);
  } catch (e) {
    failed++;
    console.error(`${repoName.padEnd(28)} FAILED: ${e.message}`);
    if (previous.repos[repoName]) result.repos[repoName] = previous.repos[repoName];
  }
}

writeFileSync(releasesFile, JSON.stringify(result, null, 2) + "\n");
console.log(`\nWrote ${releasesFile} (${Object.keys(result.apps).length} apps, ${Object.keys(result.repos).length} repos${failed ? `, ${failed} failed, kept previous data for those` : ""})`);
if (failed) process.exitCode = 1;
