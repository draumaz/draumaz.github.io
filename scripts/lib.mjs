// Shared helpers for sync.mjs and build.mjs. No dependencies.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const contentDir = join(root, "content");
export const releasesFile = join(contentDir, "releases.json");

export function loadSite() {
  return JSON.parse(readFileSync(join(contentDir, "site.json"), "utf8"));
}

/** Reads content/apps/*.md. Each file is a JSON front matter block between `---` lines, then Markdown. */
export function loadApps() {
  const dir = join(contentDir, "apps");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.slice(0, -3);
      const text = readFileSync(join(dir, f), "utf8");
      const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!m) throw new Error(`${f}: missing front matter`);
      let meta;
      try {
        meta = JSON.parse(m[1]);
      } catch (e) {
        throw new Error(`${f}: front matter is not valid JSON (${e.message})`);
      }
      for (const key of ["name", "tagline", "platform", "repo", "color", "icon", "shape"]) {
        if (!meta[key]) throw new Error(`${f}: front matter needs "${key}"`);
      }
      return { slug, ...meta, body: m[2] };
    })
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
}

export function loadReleases() {
  if (!existsSync(releasesFile)) return { fetchedAt: null, apps: {}, repos: {} };
  const data = JSON.parse(readFileSync(releasesFile, "utf8"));
  return { fetchedAt: data.fetchedAt ?? null, apps: data.apps ?? {}, repos: data.repos ?? {} };
}

/** Extracts unique `data-repo="owner/name"` entries from the root index.html in document order. */
export function loadLandingRepos() {
  const indexPath = join(root, "index.html");
  if (!existsSync(indexPath)) return [];
  const html = readFileSync(indexPath, "utf8");
  const seen = new Set();
  for (const m of html.matchAll(/\bdata-repo="([^"]+)"/g)) seen.add(m[1]);
  return [...seen];
}

export const formatVersion = (tag) => String(tag ?? "").replace(/^v/i, "");

export const latestReleaseOf = (list) => (list ?? []).find((r) => !r.prerelease) ?? (list ?? [])[0] ?? null;

export function maxIsoDate(...isos) {
  let best = null;
  let bestMs = -Infinity;
  for (const iso of isos) {
    if (!iso) continue;
    const ms = Date.parse(iso);
    if (Number.isFinite(ms) && ms > bestMs) {
      bestMs = ms;
      best = iso;
    }
  }
  return best;
}

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ---------------------------------------------------------------------------
// Markdown: the small subset the app pages use. Headings (##, ###), paragraphs,
// ordered and unordered lists, fenced code, tables, and inline code, bold,
// italics, links and images. Raw HTML is escaped, never passed through.

function inline(src, opts) {
  const codes = [];
  let s = esc(src).replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = s
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => `<img class="inline-img" src="${opts.media(url)}" alt="${alt}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => {
      const external = /^https?:/.test(url);
      return `<a href="${url}"${external ? ' rel="noopener"' : ""}>${text}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/(^|[\s(])_([^_\s][^_]*)_/g, "$1<em>$2</em>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}

export function markdown(src, opts = {}) {
  opts = { media: (u) => u, headingOffset: 0, ...opts };
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  const isBlockStart = (l) => /^(#{1,6} |```|[-*] |\d+\. |\|)/.test(l);

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    let m;
    if ((m = line.match(/^```(\w*)/))) {
      const lang = m[1];
      const body = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) body.push(lines[i]);
      i++;
      const cls = lang ? ` class="language-${lang}"` : "";
      const copy = lang === "sh" || lang === "" ? " data-copy" : "";
      out.push(`<pre${copy}><code${cls}>${esc(body.join("\n"))}</code></pre>`);
      continue;
    }
    if ((m = line.match(/^(#{1,6}) (.*)$/))) {
      const level = Math.min(6, m[1].length + opts.headingOffset);
      const id = m[2].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      out.push(`<h${level} id="${id}">${inline(m[2], opts)}</h${level}>`);
      i++;
      continue;
    }
    if (/^\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(rows[0]);
      const align = cells(rows[1] || "").map((c) => (/^-*:$/.test(c) && !/^:/.test(c) ? "end" : ""));
      const td = (tag, c, j) => `<${tag}${align[j] ? ` class="num"` : ""}>${inline(c, opts)}</${tag}>`;
      out.push(
        `<div class="table-wrap"><table><thead><tr>${head.map((c, j) => td("th", c, j)).join("")}</tr></thead><tbody>` +
          rows.slice(2).map((r) => `<tr>${cells(r).map((c, j) => td("td", c, j)).join("")}</tr>`).join("") +
          `</tbody></table></div>`
      );
      continue;
    }
    if (/^([-*]|\d+\.) /.test(line)) {
      const ordered = /^\d+\./.test(line);
      const items = [];
      while (i < lines.length && lines[i].trim()) {
        if (/^([-*]|\d+\.) /.test(lines[i])) items.push(lines[i].replace(/^([-*]|\d+\.) /, ""));
        else if (/^\s+\S/.test(lines[i]) && items.length) items[items.length - 1] += " " + lines[i].trim();
        else break;
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((it) => `<li>${inline(it, opts)}</li>`).join("")}</${tag}>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !(para.length && isBlockStart(lines[i]))) para.push(lines[i++].trim());
    out.push(`<p>${inline(para.join(" "), opts)}</p>`);
  }
  return out.join("\n");
}
