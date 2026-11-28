// Client script: the M3E components the pages use, plus a few small behaviours.
// build.mjs adds the icon imports in front of this file.
import "@m3e/web/theme";
import "@m3e/web/app-bar";
import "@m3e/web/button";
import "@m3e/web/icon-button";
import "@m3e/web/icon";
import "@m3e/web/card";
import "@m3e/web/chips";
import "@m3e/web/shape";
import "@m3e/web/expansion-panel";
import "@m3e/web/tooltip";

// --- Theme: follow system, light, or dark. Every m3e-theme on the page follows along.
const SCHEMES = [
  { id: "auto", icon: "brightness_auto", label: "Theme: follow system" },
  { id: "light", icon: "light_mode", label: "Theme: light" },
  { id: "dark", icon: "dark_mode", label: "Theme: dark" },
];
const schemeButton = document.getElementById("scheme");
const schemeTip = document.getElementById("scheme-tip");

function applyScheme(id) {
  const s = SCHEMES.find((x) => x.id === id) ?? SCHEMES[0];
  document.querySelectorAll("m3e-theme").forEach((t) => t.setAttribute("scheme", s.id));
  document.documentElement.dataset.scheme = s.id;
  if (schemeButton) {
    schemeButton.querySelector("m3e-icon")?.setAttribute("name", s.icon);
    schemeButton.setAttribute("aria-label", s.label);
  }
  if (schemeTip) schemeTip.textContent = s.label;
}

let scheme = "auto";
try { scheme = localStorage.getItem("scheme") || "auto"; } catch {}
applyScheme(scheme);

schemeButton?.addEventListener("click", () => {
  scheme = SCHEMES[(SCHEMES.findIndex((x) => x.id === scheme) + 1) % SCHEMES.length].id;
  try { localStorage.setItem("scheme", scheme); } catch {}
  applyScheme(scheme);
});

// --- Top app bar takes on its scrolled colour once the page moves.
const bar = document.querySelector("m3e-app-bar.top");
const onScroll = () => bar?.classList.toggle("scrolled", window.scrollY > 4);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// --- Copy buttons on shell snippets.
for (const pre of document.querySelectorAll("pre[data-copy]")) {
  const btn = document.createElement("m3e-icon-button");
  btn.className = "copy";
  btn.setAttribute("aria-label", "Copy");
  btn.innerHTML = '<m3e-icon variant="rounded" name="content_copy"></m3e-icon>';
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.querySelector("code").textContent);
      btn.querySelector("m3e-icon").setAttribute("name", "check");
      setTimeout(() => btn.querySelector("m3e-icon").setAttribute("name", "content_copy"), 1500);
    } catch {}
  });
  pre.append(btn);
}

// --- Downloads: the page is built with the latest release known at build time.
// If GitHub has a newer one, point the buttons at it. Cached for an hour per tab
// to stay well under GitHub's unauthenticated rate limit.
const get = document.querySelector(".get[data-repo]");
if (get) refreshRelease(get).catch(() => {});

async function refreshRelease(el) {
  const repo = el.dataset.repo;
  const key = `release:${repo}`;
  let data;
  try {
    const cached = JSON.parse(sessionStorage.getItem(key) || "null");
    if (cached && Date.now() - cached.at < 3600e3) data = cached.data;
  } catch {}
  if (!data) {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) return;
    const r = await res.json();
    data = { tag: r.tag_name, date: r.published_at, assets: r.assets.map((a) => ({ name: a.name, url: a.browser_download_url, size: a.size })) };
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch {}
  }
  if (!data.tag || data.tag === el.dataset.tag || !data.assets.length) return;

  // Match each existing button to the new file with the same name once versions are removed.
  const strip = (n, tag) => n.replace(tag, "").replace(tag.replace(/^v/, ""), "");
  const oldTag = el.dataset.tag;
  const files = el.querySelector("[data-files]");
  const oldNames = files ? [...files.querySelectorAll(".file-name")].map((n) => n.textContent) : [];
  const buttons = [...el.querySelectorAll("[data-asset]")];
  buttons.forEach((btn, i) => {
    const want = strip(oldNames[i] ?? "", oldTag);
    const match = data.assets.find((a) => strip(a.name, data.tag) === want);
    if (match) btn.setAttribute("href", match.url);
  });
  if (files) files.hidden = true; // sizes and checksums were for the old build

  el.querySelector("[data-version]").textContent = data.tag.replace(/^v/, "");
  el.querySelector("[data-date]").textContent = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(data.date));
  const note = document.createElement("p");
  note.className = "get-note";
  note.textContent = "A newer release came out since this page was built. The notes below may be for an older version.";
  el.append(note);
  el.dataset.tag = data.tag;
}
