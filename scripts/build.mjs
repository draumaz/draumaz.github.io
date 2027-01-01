// Builds the static site into dist/. Reads content/ (apps, site settings and the
// release data from `npm run sync`), writes one page per app, and bundles the
// M3E components the pages use into a single script with esbuild.
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, readFileSync, writeFileSync, cpSync, existsSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { root, contentDir, loadSite, loadApps, loadLandingRepos, loadReleases, latestReleaseOf, formatVersion, maxIsoDate, markdown, esc } from "./lib.mjs";

const dist = join(root, "dist");
const site = loadSite();
const apps = loadApps();
const releases = loadReleases();
const platforms = new Map(site.platforms.map((p) => [p.id, p]));
const usedIcons = new Set(["arrow_back", "light_mode", "dark_mode", "brightness_auto", "code", "content_copy", "check", "download", "open_in_new"]);

for (const app of apps) {
  if (!platforms.has(app.platform)) throw new Error(`${app.slug}: unknown platform "${app.platform}" (see content/site.json)`);
  for (const s of app.screenshots ?? []) {
    if (!existsSync(join(contentDir, "media", s.src))) throw new Error(`${app.slug}: missing screenshot content/media/${s.src}`);
  }
}

// ---------------------------------------------------------------------------
// Formatting

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fmtDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : "");
const fmtSize = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

const icon = (name, attrs = "") => {
  usedIcons.add(name);
  return `<m3e-icon variant="rounded" name="${name}"${attrs ? " " + attrs : ""}></m3e-icon>`;
};

/** The app's mark: an M3 shape in its own colour, holding an icon or a small image. */
function mark(app, size) {
  const inner = app.iconImage
    ? `<img src="{{base}}media/${app.iconImage}" alt="" class="pixel">`
    : icon(app.icon, 'aria-hidden="true"');
  return `<span class="mark mark-${size}"><m3e-shape name="${app.shape}" aria-hidden="true"></m3e-shape>${inner}</span>`;
}

function latestRelease(slug) {
  return latestReleaseOf(releases.apps[slug]?.releases);
}

function licenseOf(app) {
  return app.license || releases.apps[app.slug]?.repo?.license || "";
}

/** Label and ordering for a release file. `assetLabels` maps a substring of the file name to a label. */
function describeAssets(app, release) {
  const labels = Object.entries(app.assetLabels ?? {});
  const files = release.assets.map((a) => {
    const hit = labels.find(([key]) => a.name.toLowerCase().includes(key.toLowerCase()));
    const isWear = /wear/i.test(a.name);
    const label = hit ? hit[1] : isWear ? "Wear OS app" : /\.apk$/i.test(a.name) ? "Download APK" : a.name;
    return { ...a, label, isWear };
  });
  // The file for the app's own platform goes first.
  return files.sort((a, b) => Number(b.isWear === (app.platform === "wear")) - Number(a.isWear === (app.platform === "wear")));
}

// ---------------------------------------------------------------------------
// Page shell

function page({ title, description, base, color, body, canonicalPath }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta name="theme-color" content="${color}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${base}assets/google-sans-flex.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}assets/site.css">
<script type="module" src="${base}assets/site.js"></script>
</head>
<body>
<m3e-theme color="${color}" scheme="auto" motion="expressive">
<script>try{var s=localStorage.getItem("scheme");if(s)document.currentScript.parentElement.setAttribute("scheme",s)}catch(e){}</script>
<noscript><style>m3e-theme{visibility:visible!important}</style></noscript>
${body.replaceAll("{{base}}", base)}
</m3e-theme>
</body>
</html>
`;
}

function topBar({ base, back }) {
  const lead = back
    ? `<m3e-icon-button slot="leading" id="back" href="${base}" aria-label="All apps">${icon("arrow_back")}</m3e-icon-button>
  <m3e-tooltip for="back">All apps</m3e-tooltip>
  <a slot="title" class="bar-title" href="${base}">${esc(site.title)}</a>`
    : `<span slot="title" class="bar-title">${esc(site.title)}</span>`;
  return `<m3e-app-bar class="top">
  ${lead}
  <m3e-icon-button slot="trailing" id="scheme" aria-label="Theme: follow system">${icon("brightness_auto")}</m3e-icon-button>
  <m3e-tooltip for="scheme" id="scheme-tip">Theme: follow system</m3e-tooltip>
  <m3e-icon-button slot="trailing" id="gh" href="https://github.com/${site.github}" aria-label="GitHub">${icon("code")}</m3e-icon-button>
  <m3e-tooltip for="gh">${esc(site.github)} on GitHub</m3e-tooltip>
  ${site.kofi ? `<m3e-icon-button slot="trailing" id="kofi" href="${esc(site.kofi)}" aria-label="Ko-fi">${icon("local_cafe")}</m3e-icon-button>
  <m3e-tooltip for="kofi">Support on Ko-fi</m3e-tooltip>` : ""}
</m3e-app-bar>`;
}

const footer = (base) => `<footer class="site-footer">
  <p>Made by <a href="https://github.com/${site.github}">${esc(site.title)}</a>. Built with <a href="https://matraic.github.io/m3e/">M3E</a> and set in Google Sans Flex.
  Release data last fetched ${fmtDate(releases.fetchedAt) || "never"}.</p>
</footer>`;

// ---------------------------------------------------------------------------
// Landing page (hydrates root index.html with synced release and push data)

const landingRepos = loadLandingRepos();

function repoInfoFor(repo) {
  const info = releases.repos?.[repo];
  if (info) return info;
  const app = apps.find((a) => a.repo === repo);
  if (!app) return null;
  const rel = latestRelease(app.slug);
  return {
    pushedAt: releases.apps[app.slug]?.repo?.pushedAt ?? null,
    latestRelease: rel ? { tag: rel.tag, date: rel.date, url: rel.url } : null,
  };
}

function pullRequestRow({ repo, number, title, merged }) {
  return `<li>
              <a href="https://github.com/${esc(repo)}/pull/${number}" target="_blank" rel="noopener">
                <md-icon aria-hidden="true">merge</md-icon>
                <span class="pr-title">${esc(title)}</span>
                <span class="pr-repo">${esc(repo)} #${number}</span>
                <time datetime="${esc(merged)}">Merged ${fmtDate(merged)}</time>
                <md-icon aria-hidden="true">open_in_new</md-icon>
              </a>
            </li>`;
}

function buildLandingPage() {
  const prs = JSON.parse(readFileSync(join(contentDir, "merged-prs.json"), "utf8"))
    .sort((a, b) => Date.parse(b.merged) - Date.parse(a.merged));
  const version = (file) => createHash("sha256").update(readFileSync(join(root, file))).digest("hex").slice(0, 12);
  let html = readFileSync(join(root, "index.html"), "utf8")
    .replace("{{prCount}}", prs.length)
    .replace("{{mergedPRs}}", () => prs.map(pullRequestRow).join("\n            "))
    .replace('href="styles.css"', `href="styles.css?v=${version("styles.css")}"`)
    .replace('src="landing.js"', `src="landing.js?v=${version("src/landing.js")}"`);
  let matched = 0;

  html = html.replace(/<md-card\b([^>]*\bdata-repo="([^"]+)"[^>]*)>([\s\S]*?)<\/md-card>/g, (full, rawAttrs, repo, inner) => {
    matched++;
    const info = repoInfoFor(repo);
    if (!info) return full;

    const rel = info.latestRelease ?? null;
    const pushedAt = info.pushedAt ?? "";
    const updatedIso = maxIsoDate(pushedAt, rel?.date);
    const updatedDate = updatedIso ? updatedIso.slice(0, 10) : "";

    const cleanedAttrs = rawAttrs
      .replace(/\s+data-(?:pushed-at|updated|tag|release-date)="[^"]*"/g, "");
    const attrs = `${cleanedAttrs} data-pushed-at="${esc(pushedAt)}" data-updated="${esc(updatedIso ?? "")}" data-tag="${esc(rel?.tag ?? "")}" data-release-date="${esc(rel?.date ?? "")}"`;

    let meta;
    if (rel && updatedDate) {
      meta = `<p class="project-meta">\n  <a href="https://github.com/${esc(repo)}/releases/latest" target="_blank">Version ${esc(formatVersion(rel.tag))}</a>\n  · Updated <time datetime="${updatedDate}">${updatedDate}</time>\n</p>`;
    } else if (updatedDate) {
      meta = `<p class="project-meta">Updated <time datetime="${updatedDate}">${updatedDate}</time></p>`;
    } else if (rel) {
      meta = `<p class="project-meta"><a href="https://github.com/${esc(repo)}/releases/latest" target="_blank">Version ${esc(formatVersion(rel.tag))}</a></p>`;
    }

    let nextInner = meta ? inner.replace(/<p class="project-meta">[\s\S]*?<\/p>/, meta) : inner;

    if (rel) {
      nextInner = nextInner.replace(/<div class="project-card-links">([\s\S]*?)<\/div>/, (linksBlock, linksInner) => {
        if (linksInner.includes("/releases/latest")) return linksBlock;
        return `<div class="project-card-links">${linksInner.trimEnd()}\n              <a href="https://github.com/${esc(repo)}/releases/latest" target="_blank">Latest release</a>\n            </div>`;
      });
    }

    return `<md-card${attrs}>${nextInner}</md-card>`;
  });

  if (matched !== landingRepos.length) {
    throw new Error(`index.html: hydrated ${matched} data-repo cards, expected ${landingRepos.length}`);
  }

  if (releases.fetchedAt) {
    html = html.replace(
      /<time data-fetched-at datetime="[^"]*">[\s\S]*?<\/time>/,
      `<time data-fetched-at datetime="${esc(releases.fetchedAt)}">${fmtDate(releases.fetchedAt)}</time>`
    );
  }

  return html;
}

// ---------------------------------------------------------------------------
// App pages

function downloads(app) {
  const rel = latestRelease(app.slug);
  const repoUrl = `https://github.com/${app.repo}`;
  if (!rel || !rel.assets.length) {
    const how = /^## (Installing|Building)/m.exec(app.body);
    const anchor = how ? `#${how[1].toLowerCase()}` : "";
    return `<div class="get">
  <p class="get-note">There's no prebuilt download${rel ? " for the latest release" : ""} yet. ${anchor ? `See <a href="${anchor}">${how[1].toLowerCase()}</a> below, or get` : "Get"} the source from GitHub.</p>
  <div class="get-buttons">
    ${anchor ? `<m3e-button variant="filled" size="medium" href="${anchor}">${icon("download", 'slot="icon"')}${how[1] === "Building" ? "How to build" : "How to install"}</m3e-button>` : ""}
    <m3e-button variant="${anchor ? "outlined" : "filled"}" size="medium" href="${repoUrl}">${icon("code", 'slot="icon"')}Source code</m3e-button>
  </div>
</div>`;
  }
  const files = describeAssets(app, rel);
  const buttons = files
    .map((f, i) => `<m3e-button variant="${i === 0 ? "filled" : "tonal"}" size="medium" href="${esc(f.url)}" data-asset>${icon("download", 'slot="icon"')}${esc(f.label)}</m3e-button>`)
    .join("\n    ");
  const details = files
    .map((f) => `<li><span class="file-name">${esc(f.name)}</span><span>${fmtSize(f.size)}</span>${f.digest ? `<code class="digest" title="${esc(f.digest)}">${esc(f.digest.replace(/^sha256:/, "SHA-256 ").slice(0, 23))}…</code>` : ""}</li>`)
    .join("");
  return `<div class="get" data-repo="${esc(app.repo)}" data-tag="${esc(rel.tag)}">
  <p class="get-version">Version <strong data-version>${esc(rel.tag.replace(/^v/, ""))}</strong>, released <span data-date>${fmtDate(rel.date)}</span></p>
  <div class="get-buttons" data-buttons>
    ${buttons}
    <m3e-button variant="outlined" size="medium" href="${repoUrl}">${icon("code", 'slot="icon"')}Source code</m3e-button>
  </div>
  <ul class="files" data-files>${details}</ul>
</div>`;
}

function stripLeadingHeading(html) {
  return html.replace(/^\s*<h[1-3][^>]*>[\s\S]*?<\/h[1-3]>\s*/, "");
}

function releaseNotes(app) {
  const all = releases.apps[app.slug]?.releases ?? [];
  if (!all.length) return "";
  const [latest, ...older] = all;
  const notes = stripLeadingHeading(latest.bodyHtml);
  const olderList = older.length
    ? `<m3e-expansion-panel class="panel">
  <span slot="header">Older versions</span>
  <ul class="older">
  ${older
    .map(
      (r) => `<li>
    <a href="${esc(r.url)}"><strong>${esc(r.tag.replace(/^v/, ""))}</strong></a> <span class="muted">${fmtDate(r.date)}</span>
    ${r.assets.map((a) => `<a class="file-link" href="${esc(a.url)}">${esc(a.name)}</a> <span class="muted">${fmtSize(a.size)}</span>`).join(" · ")}
  </li>`
    )
    .join("\n  ")}
  </ul>
</m3e-expansion-panel>`
    : "";
  // Short notes are shown in full. Long ones start folded, with only their first paragraph showing.
  const text = notes.replace(/<[^>]+>/g, "");
  const lead = notes.match(/^\s*<p>[\s\S]*?<\/p>/)?.[0] ?? "";
  const body = text.length < 1200
    ? `<div class="notes prose">${notes}</div>`
    : `${lead ? `<div class="notes prose">${lead}</div>` : ""}
  <m3e-expansion-panel class="panel">
    <span slot="header">All changes in ${esc(latest.tag.replace(/^v/, ""))}</span>
    <div class="notes prose">${lead ? notes.replace(lead, "") : notes}</div>
  </m3e-expansion-panel>`;
  return `<section class="notes-section" aria-labelledby="whats-new">
  <h2 id="whats-new">What's new in ${esc(latest.tag.replace(/^v/, ""))}</h2>
  ${notes.trim() ? body : `<p class="muted">No release notes.</p>`}
  ${olderList}
  <p class="release-link"><a href="${esc(latest.url)}">This release on GitHub</a></p>
</section>`;
}

function screenshots(app) {
  const shots = app.screenshots ?? [];
  if (!shots.length) return "";
  return `<section class="shots" aria-label="Screenshots">
  <div class="shots-strip" tabindex="0">
  ${shots
    .map(
      (s) => `<figure class="shot ${s.kind === "wide" ? "shot-wide" : "shot-tall"}">
    <a href="{{base}}media/${s.src}"><img src="{{base}}media/${s.src}" alt="${esc(s.alt)}" loading="lazy" decoding="async"></a>
    ${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ""}
  </figure>`
    )
    .join("\n  ")}
  </div>
</section>`;
}

function appPage(app) {
  const base = "../";
  const p = platforms.get(app.platform);
  const repoUrl = `https://github.com/${app.repo}`;
  const license = licenseOf(app);
  const chips = [
    `<m3e-chip>${icon(p.icon, 'slot="icon"')}${esc(p.name)}</m3e-chip>`,
    ...(app.alsoOn ?? []).map((id) => platforms.get(id)).filter(Boolean).map((q) => `<m3e-chip>${icon(q.icon, 'slot="icon"')}${esc(q.name)}</m3e-chip>`),
    license ? `<m3e-chip>${esc(license)}</m3e-chip>` : "",
  ].join("");

  const facts = [
    ["Requires", (app.requires ?? []).map(esc).join("<br>")],
    ["Package", app.package ? `<code>${esc(app.package)}</code>` : ""],
    ["License", license ? esc(license) : "Not specified"],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join("");

  const body = markdown(app.body, { media: (u) => (/^https?:/.test(u) ? u : `${base}media/${u}`) });

  return page({
    title: `${app.name}: ${app.tagline}`,
    description: app.tagline,
    base,
    color: app.color,
    body: `${topBar({ base, back: true })}
<main class="wrap app-page">
  <header class="hero">
    ${mark(app, "lg")}
    <div class="hero-text">
      <h1>${esc(app.name)}</h1>
      <p class="hero-tagline">${esc(app.tagline)}</p>
      <m3e-chip-set class="hero-chips">${chips}</m3e-chip-set>
    </div>
  </header>

  <m3e-card class="get-card" variant="filled">
    <div slot="content">${downloads(app)}</div>
  </m3e-card>

  ${screenshots(app)}

  <div class="columns">
    <article class="prose">
${body}
    </article>
    <aside class="facts" aria-label="Details">
      <dl>${facts}</dl>
      <nav class="links" aria-label="Links">
        <a href="${repoUrl}">${icon("code", 'aria-hidden="true"')}Source code</a>
        <a href="${repoUrl}/issues">${icon("open_in_new", 'aria-hidden="true"')}Report a problem</a>
        ${releases.apps[app.slug]?.releases?.length ? `<a href="${repoUrl}/releases">${icon("open_in_new", 'aria-hidden="true"')}All releases</a>` : ""}
      </nav>
    </aside>
  </div>

  ${releaseNotes(app)}
</main>
${footer(base)}`,
  });
}

// ---------------------------------------------------------------------------
// Write everything

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "assets"), { recursive: true });

writeFileSync(join(dist, "index.html"), buildLandingPage());
for (const app of apps) {
  mkdirSync(join(dist, app.slug), { recursive: true });
  writeFileSync(join(dist, app.slug, "index.html"), appPage(app));
}

// Keep bookmarks to DuoPivot’s former project page working.
mkdirSync(join(dist, "duo-screen-picker"), { recursive: true });
writeFileSync(join(dist, "duo-screen-picker", "index.html"),
  '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../duopivot/"><title>DuoPivot</title><a href="../duopivot/">DuoPivot</a>');

// Icons are registered as inline SVG, so only the ones the pages use get bundled.
const iconsModule = [...usedIcons].sort().map((n) => `import "@m3e/icons/rounded/${n}";`).join("\n");

await build({
  stdin: {
    contents: `${iconsModule}\nimport "./main.js";`,
    resolveDir: join(root, "src"),
    sourcefile: "entry.js",
  },
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  legalComments: "none",
  outfile: join(dist, "assets", "site.js"),
  logLevel: "warning",
});

cpSync(join(root, "styles.css"), join(dist, "styles.css"));
cpSync(join(root, "theme.css"), join(dist, "theme.css"));
cpSync(join(root, "kuu-symbol.webp"), join(dist, "kuu-symbol.webp"));
cpSync(join(root, "src", "landing.js"), join(dist, "landing.js"));
cpSync(join(root, "src", "site.css"), join(dist, "assets", "site.css"));
cpSync(join(root, "src", "fonts", "google-sans-flex.woff2"), join(dist, "assets", "google-sans-flex.woff2"));
cpSync(join(root, "src", "favicon.svg"), join(dist, "favicon.svg"));
cpSync(join(contentDir, "media"), join(dist, "media"), { recursive: true });
writeFileSync(join(dist, ".nojekyll"), "");

console.log(`Built landing page (${landingRepos.length} cards) and ${apps.length} app pages into dist/ (${usedIcons.size} icons, release data from ${releases.fetchedAt ?? "nowhere: run npm run sync"})`);
