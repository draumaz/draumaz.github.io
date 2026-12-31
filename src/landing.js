// Live refresh for the landing page. Build time bakes the latest known push
// dates and releases into index.html; this fills the gap between scheduled
// rebuilds using 2 lightweight GitHub API calls (cached for 10 minutes per tab).
const CACHE_KEY = "draumaz:landing-refresh:v1";
const TTL_MS = 10 * 60 * 1000;
const MAX_RELEASE_PROBES = 5;

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const headers = { Accept: "application/vnd.github+json" };

function maxIso(...isos) {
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

function formatVersion(tag) {
  return String(tag ?? "").replace(/^v/i, "");
}

function readCache() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (cached && Date.now() - cached.at < TTL_MS) return cached;
  } catch {}
  return null;
}

function writeCache(data) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {}
}

async function fetchJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) return null;
  return res.json();
}

function applyData(cards, fetchedEl, bakedFetchedAt, data) {
  const pushedByRepo = data.pushedByRepo ?? {};
  const releaseByRepo = data.releaseByRepo ?? {};

  for (const card of cards) {
    const repo = card.dataset.repo;
    if (!repo) continue;
    const key = repo.toLowerCase();
    const livePushed = pushedByRepo[key] || null;
    const liveRel = releaseByRepo[key] || null;

    const currentRelDate = card.dataset.releaseDate || "";
    const isNewerRelease = Boolean(
      liveRel?.tag &&
        liveRel?.date &&
        (!currentRelDate || Date.parse(liveRel.date) > Date.parse(currentRelDate))
    );

    const effectiveTag = isNewerRelease ? liveRel.tag : card.dataset.tag || "";
    const effectiveRelDate = isNewerRelease ? liveRel.date : currentRelDate;
    const effectiveUpdatedIso = maxIso(
      card.dataset.updated,
      livePushed,
      isNewerRelease ? liveRel.date : null
    );

    if (!isNewerRelease && effectiveUpdatedIso === (card.dataset.updated || null)) {
      continue;
    }

    const updatedDate = effectiveUpdatedIso ? effectiveUpdatedIso.slice(0, 10) : "";
    const metaEl = card.querySelector(".project-meta");
    if (metaEl && (effectiveTag || updatedDate)) {
      const nodes = [];
      if (effectiveTag) {
        const a = document.createElement("a");
        a.href = `https://github.com/${repo}/releases/latest`;
        a.target = "_blank";
        a.textContent = `Version ${formatVersion(effectiveTag)}`;
        nodes.push(a);
      }
      if (updatedDate) {
        nodes.push(document.createTextNode(effectiveTag ? " · Updated " : "Updated "));
        const time = document.createElement("time");
        time.setAttribute("datetime", updatedDate);
        time.textContent = updatedDate;
        nodes.push(time);
      }
      metaEl.replaceChildren(...nodes);
    }

    if (effectiveTag) {
      const linksEl = card.querySelector(".project-card-links");
      if (linksEl && !linksEl.querySelector('a[href*="/releases/latest"]')) {
        const a = document.createElement("a");
        a.href = `https://github.com/${repo}/releases/latest`;
        a.target = "_blank";
        a.textContent = "Latest release";
        linksEl.append(a);
      }
    }

    if (livePushed && (!card.dataset.pushedAt || Date.parse(livePushed) > Date.parse(card.dataset.pushedAt))) {
      card.dataset.pushedAt = livePushed;
    }
    if (effectiveUpdatedIso) card.dataset.updated = effectiveUpdatedIso;
    if (effectiveTag) card.dataset.tag = effectiveTag;
    if (effectiveRelDate) card.dataset.releaseDate = effectiveRelDate;
  }

  if (
    fetchedEl &&
    data.fetchedAt &&
    (!bakedFetchedAt || Date.parse(data.fetchedAt) > Date.parse(bakedFetchedAt))
  ) {
    fetchedEl.setAttribute("datetime", data.fetchedAt);
    fetchedEl.textContent = dateFmt.format(new Date(data.fetchedAt));
  }
}

async function refresh() {
  const cards = [...document.querySelectorAll("md-card[data-repo]")];
  if (!cards.length) return;
  const fetchedEl = document.querySelector("time[data-fetched-at]");
  const bakedFetchedAt = fetchedEl?.getAttribute("datetime") || "";

  const cached = readCache();
  if (cached) {
    applyData(cards, fetchedEl, bakedFetchedAt, cached);
    return;
  }

  const owners = [...new Set(cards.map((c) => c.dataset.repo.split("/")[0]).filter(Boolean))];
  const pushedByRepo = {};
  const releaseByRepo = {};
  let reposOk = false;

  await Promise.all(
    owners.map(async (owner) => {
      const [repos, events] = await Promise.all([
        fetchJson(`https://api.github.com/users/${owner}/repos?type=owner&sort=pushed&per_page=100`),
        fetchJson(`https://api.github.com/users/${owner}/events/public?per_page=30`),
      ]);
      if (Array.isArray(repos)) {
        reposOk = true;
        for (const r of repos) {
          if (r?.full_name && r.pushed_at) pushedByRepo[r.full_name.toLowerCase()] = r.pushed_at;
        }
      }
      if (Array.isArray(events)) {
        for (const ev of events) {
          if (ev?.type !== "ReleaseEvent" || ev.payload?.action !== "published") continue;
          const rel = ev.payload.release;
          const repoName = ev.repo?.name;
          if (!rel || !repoName || rel.draft || rel.prerelease || !rel.tag_name) continue;
          const date = rel.published_at || ev.created_at;
          if (!date) continue;
          const key = repoName.toLowerCase();
          const prev = releaseByRepo[key];
          if (!prev || Date.parse(date) > Date.parse(prev.date)) {
            releaseByRepo[key] = { tag: rel.tag_name, date };
          }
        }
      }
    })
  );

  if (!reposOk) return;

  // Catch CI/bot-published releases that may not appear in the owner's public events.
  const probes = cards
    .filter((card) => {
      const repo = card.dataset.repo;
      const key = repo.toLowerCase();
      if (releaseByRepo[key]) return false;
      const livePushed = pushedByRepo[key];
      if (!livePushed) return false;
      const baseline = card.dataset.pushedAt || bakedFetchedAt;
      return !baseline || Date.parse(livePushed) > Date.parse(baseline);
    })
    .slice(0, MAX_RELEASE_PROBES);

  await Promise.all(
    probes.map(async (card) => {
      const repo = card.dataset.repo;
      const rel = await fetchJson(`https://api.github.com/repos/${repo}/releases/latest`);
      if (!rel || rel.draft || rel.prerelease || !rel.tag_name || !rel.published_at) return;
      releaseByRepo[repo.toLowerCase()] = { tag: rel.tag_name, date: rel.published_at };
    })
  );

  const data = { at: Date.now(), fetchedAt: new Date().toISOString(), pushedByRepo, releaseByRepo };
  writeCache(data);
  applyData(cards, fetchedEl, bakedFetchedAt, data);
}

refresh().catch(() => {});

// A horizontal gesture belongs to the innermost gallery or slider.
function onSwipe(area, accepts, move) {
  let start;
  area.addEventListener("touchstart", (event) => {
    start = event.touches.length === 1 && accepts(event.target) ? event.touches[0] : null;
  }, { passive: true });
  area.addEventListener("touchcancel", () => { start = null; });
  area.addEventListener("touchend", (event) => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) >= Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
  });
}

for (const gallery of document.querySelectorAll(".screenshot-gallery")) {
  const views = [...gallery.querySelectorAll('input[type="radio"]')];
  onSwipe(gallery, (target) => target.matches(".screenshot-gallery > img"), (step) => {
    const current = views.findIndex((view) => view.checked);
    views[(current + step + views.length) % views.length].click();
  });
}

function setupFeatured(section) {
  const track = section.querySelector(".slides");
  const cards = [...track.querySelectorAll(".project")];
  if (cards.length < 2) return;

  const controls = section.querySelector(".slider-controls");
  const rotation = controls.querySelector(".rotation");
  const picker = controls.querySelector(".project-picker");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let playing = !reduced.matches;
  let visible = false;
  let hovering = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (playing && visible && !hovering && !document.hidden) {
      timer = setTimeout(() => show(current + 1), 5000);
    }
  }

  function setPlaying(value) {
    playing = value;
    rotation.setAttribute("aria-label", playing ? "Pause slideshow" : "Play slideshow");
    rotation.querySelector("md-icon").textContent = playing ? "pause" : "play_arrow";
    track.setAttribute("aria-live", playing ? "off" : "polite");
    schedule();
  }

  function setDetails(button, expanded) {
    button.setAttribute("aria-expanded", String(expanded));
    button.textContent = expanded ? "Hide details" : "Show details";
  }

  const choices = cards.map((card, index) => {
    const name = card.querySelector(".title").textContent;
    const choice = document.createElement("button");
    choice.type = "button";
    choice.textContent = name;
    choice.setAttribute("aria-label", name);
    choice.addEventListener("click", () => select(index));
    picker.append(choice);

    card.setAttribute("role", "group");
    card.setAttribute("aria-roledescription", "slide");
    card.setAttribute("aria-label", name + ", " + (index + 1) + " of " + cards.length);

    const details = document.createElement("button");
    details.type = "button";
    details.className = "project-details";
    setDetails(details, false);
    details.addEventListener("click", () => setDetails(details, details.ariaExpanded !== "true"));
    card.querySelector(".project-head").after(details);
    return choice;
  });

  function show(index) {
    const next = (index + cards.length) % cards.length;
    if (next !== current) setDetails(cards[current].querySelector(".project-details"), false);
    cards.forEach((card, i) => {
      card.inert = i !== next;
      if (i === next) choices[i].setAttribute("aria-current", "true");
      else choices[i].removeAttribute("aria-current");
    });
    if (!reduced.matches && next !== current) {
      for (const card of cards) card.getAnimations().forEach((animation) => animation.cancel());
      const direction = index > current ? 1 : -1;
      const motion = { duration: 400, easing: "cubic-bezier(.2, 0, 0, 1)" };
      cards[current].animate([
        { visibility: "visible", opacity: 1, translate: "0 0" },
        { visibility: "visible", opacity: 0, translate: -direction * 100 + "% 0" },
      ], motion);
      cards[next].animate([
        { translate: direction * 100 + "% 0" },
        { translate: "0 0" },
      ], motion);
    }
    current = next;
    schedule();
  }

  function select(index) {
    setPlaying(false);
    show(index);
  }

  rotation.addEventListener("click", () => setPlaying(!playing));
  controls.querySelector(".previous").addEventListener("click", () => select(current - 1));
  controls.querySelector(".next").addEventListener("click", () => select(current + 1));
  controls.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    select(current + (event.key === "ArrowLeft" ? -1 : 1));
    choices[current].focus({ preventScroll: true });
  });

  onSwipe(track, (target) => !target.closest(".screenshot-gallery, .kuda-phones"), (step) => select(current + step));
  track.addEventListener("touchstart", (event) => {
    if (event.target.closest(".screenshot-gallery, .kuda-phones")) setPlaying(false);
    else clearTimeout(timer);
  }, { passive: true });
  track.addEventListener("touchend", schedule);
  track.addEventListener("touchcancel", schedule);
  track.addEventListener("focusin", () => setPlaying(false));
  track.addEventListener("click", () => setPlaying(false));
  track.addEventListener("pointerenter", (event) => {
    hovering = event.pointerType === "mouse";
    schedule();
  });
  track.addEventListener("pointerleave", () => { hovering = false; schedule(); });
  reduced.addEventListener("change", () => setPlaying(false));
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(track);

  section.dataset.slider = "";
  section.setAttribute("aria-roledescription", "carousel");
  show(0);
  setPlaying(playing);
  controls.hidden = false;
}

setupFeatured(document.querySelector(".featured"));

// The fragments also support direct links and browser history.
const workTabs = document.querySelector(".work-tabs");
const tabs = [...workTabs.querySelectorAll('[role="tab"]')];
function syncWorkTabs() {
  const active = location.hash === "#merged-prs" ? tabs[1] : tabs[0];
  for (const tab of tabs) {
    tab.setAttribute("aria-selected", String(tab === active));
    tab.tabIndex = tab === active ? 0 : -1;
  }
}

workTabs.addEventListener("keydown", (event) => {
  const index = tabs.indexOf(event.target);
  const next = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1, " ": index }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  tabs[next].focus({ preventScroll: true });
  tabs[next].click();
});
window.addEventListener("hashchange", syncWorkTabs);
syncWorkTabs();
