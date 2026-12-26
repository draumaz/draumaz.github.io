// Builds the static site into dist/. Reads content/ (apps, site settings and the
// release data from `npm run sync`), writes one page per app, and bundles the
// M3E components the pages use into a single script with esbuild.
import { mkdirSync, rmSync, writeFileSync, cpSync, existsSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { root, contentDir, loadSite, loadApps, loadReleases, markdown, esc } from "./lib.mjs";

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
const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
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
  const r = releases.apps[slug]?.releases ?? [];
  return r.find((x) => !x.prerelease) ?? r[0] ?? null;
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
// Home page

function appCard(app) {
  const rel = latestRelease(app.slug);
  const also = (app.alsoOn ?? []).map((p) => platforms.get(p)?.name).filter(Boolean);
  const meta = rel
    ? `Version ${esc(rel.tag.replace(/^v/, ""))} · ${monthFmt.format(new Date(rel.date))}`
    : "Build from source";
  return `<m3e-theme color="${app.color}" class="card-theme">
<m3e-card actionable href="${app.slug}/" class="app-card">
  <div slot="content" class="app-card-body">
    ${mark(app, "sm")}
    <div class="app-card-text">
      <h3 class="app-name">${esc(app.name)}</h3>
      <p class="app-tagline">${esc(app.tagline)}</p>
      <p class="app-meta">${meta}${also.length ? ` · Also on ${also.join(", ")}` : ""}</p>
    </div>
  </div>
</m3e-card>
</m3e-theme>`;
}

function homePage() {
  const sections = site.platforms
    .map((p) => {
      const list = apps.filter((a) => a.platform === p.id);
      if (!list.length) return "";
      return `<section class="platform" id="${p.id}" aria-labelledby="h-${p.id}">
  <header class="platform-head">
    ${icon(p.icon, 'class="platform-icon" aria-hidden="true"')}
    <div>
      <h2 id="h-${p.id}">${esc(p.name)}</h2>
      <p>${esc(p.blurb)}</p>
    </div>
  </header>
  <div class="card-grid">
${list.map(appCard).join("\n")}
  </div>
</section>`;
    })
    .join("\n");

  const jump = site.platforms
    .filter((p) => apps.some((a) => a.platform === p.id))
    .map((p) => `<a class="jump-link" href="#${p.id}">${icon(p.icon, 'aria-hidden="true"')}${esc(p.name)}</a>`)
    .join("");

  return page({
    title: `${site.title}: apps`,
    description: site.description,
    base: "",
    color: site.color,
    body: `${topBar({ base: "" })}
<main class="wrap">
  <div class="intro">
    <h1>Apps</h1>
    <p>${esc(site.intro)}</p>
    <nav class="jump" aria-label="Platforms">${jump}</nav>
  </div>
  ${sections}
</main>
${footer("")}`,
  });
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

writeFileSync(join(dist, "index.html"), homePage());
for (const app of apps) {
  mkdirSync(join(dist, app.slug), { recursive: true });
  writeFileSync(join(dist, app.slug, "index.html"), appPage(app));
}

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

cpSync(join(root, "src", "site.css"), join(dist, "assets", "site.css"));
cpSync(join(root, "src", "fonts", "google-sans-flex.woff2"), join(dist, "assets", "google-sans-flex.woff2"));
cpSync(join(root, "src", "favicon.svg"), join(dist, "favicon.svg"));
cpSync(join(contentDir, "media"), join(dist, "media"), { recursive: true });
writeFileSync(join(dist, ".nojekyll"), "");

console.log(`Built ${apps.length} app pages into dist/ (${usedIcons.size} icons, release data from ${releases.fetchedAt ?? "nowhere: run npm run sync"})`);
