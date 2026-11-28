// Fetches repository and release data for every app from the GitHub API and
// writes content/releases.json, which build.mjs reads. Run with `npm run sync`.
//
// Unauthenticated requests are limited to 60 an hour, about 2 per app. Set
// GITHUB_TOKEN (any token with public read access) to raise that.
import { writeFileSync } from "node:fs";
import { loadApps, loadReleases, releasesFile } from "./lib.mjs";

const KEEP = 6; // releases kept per app: the latest plus a few older ones

const headers = {
  Accept: "application/vnd.github.full+json", // includes body_html, rendered and sanitized by GitHub
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "app-portal-sync",
};
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET ${path}: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const previous = loadReleases();
const result = { fetchedAt: new Date().toISOString(), apps: {} };
let failed = 0;

for (const app of loadApps()) {
  try {
    const [repo, releases] = await Promise.all([get(`/repos/${app.repo}`), get(`/repos/${app.repo}/releases?per_page=${KEEP + 4}`)]);
    if (!repo) throw new Error(`repository ${app.repo} not found (private, renamed or deleted?)`);
    result.apps[app.slug] = {
      repo: {
        description: repo.description,
        license: repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? repo.license.spdx_id : null,
        defaultBranch: repo.default_branch,
        pushedAt: repo.pushed_at,
        stars: repo.stargazers_count,
      },
      releases: (releases ?? [])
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
        })),
    };
    const latest = result.apps[app.slug].releases[0];
    console.log(`${app.slug.padEnd(20)} ${latest ? `${latest.tag} (${latest.assets.length} files)` : "no releases"}`);
  } catch (e) {
    failed++;
    console.error(`${app.slug.padEnd(20)} FAILED: ${e.message}`);
    // Keep the last good data rather than dropping the app's downloads.
    if (previous.apps[app.slug]) result.apps[app.slug] = previous.apps[app.slug];
  }
}

writeFileSync(releasesFile, JSON.stringify(result, null, 2) + "\n");
console.log(`\nWrote ${releasesFile}${failed ? ` (${failed} failed, kept previous data for those)` : ""}`);
if (failed) process.exitCode = 1;
