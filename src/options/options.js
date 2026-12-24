/* global zerofanityHasHostAccess, zerofanityActivateOnAllSites, zerofanityUiApi,
   zerofanityReadSettings, zerofanityWriteSettings, zerofanityReadTotal, zerofanityApplyTheme, zerofanitySiteKey,
   zerofanityFormatCount, zerofanityDecryptBlacklist */

const api = zerofanityUiApi;
const DEFAULTS = globalThis.ZEROFANITY_DEFAULTS;

const el = {
  version: document.getElementById("version"),
  permCard: document.getElementById("permCard"),
  grantBtn: document.getElementById("grantBtn"),
  siteBadge: document.getElementById("siteBadge"),
  siteFavicon: document.getElementById("siteFavicon"),
  siteHost: document.getElementById("siteHost"),
  siteFilter: document.getElementById("siteFilter"),
  pageCount: document.getElementById("pageCount"),
  enabled: document.getElementById("enabled"),
  multiwordFilter: document.getElementById("multiwordFilter"),
  theme: document.getElementById("theme"),
  totalCount: document.getElementById("totalCount"),
  resetStats: document.getElementById("resetStats"),
  listTotal: document.getElementById("listTotal"),
  sitesText: document.getElementById("sitesText"),
  sitesApply: document.getElementById("sitesApply"),
  sitesRevert: document.getElementById("sitesRevert"),
  modeInputs: [...document.querySelectorAll('input[name="filterMode"]')],
  categoryInputs: [...document.querySelectorAll("[data-category]")],
};

let settings = {};
let tab = null;
let siteKey = "";

function sitesFromSettings() {
  return Array.isArray(settings.disabledSites) ? settings.disabledSites : [];
}

function parseSites(text) {
  const out = new Set();
  for (const line of text.split(/\r?\n/)) {
    const key = zerofanitySiteKey(line);
    if (key) out.add(key);
  }
  return [...out].sort();
}

async function findTargetTab() {
  const isWeb = (t) => t?.url && /^https?:/i.test(t.url);
  const [active] = await api.tabs.query({ active: true, currentWindow: true });
  if (isWeb(active)) return active;
  const all = await api.tabs.query({});
  const web = all.filter(isWeb).sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
  return web[0] || active || null;
}

function zerofanityNormalizeFaviconUrl(raw) {
  const icon = String(raw || "").trim();
  if (!icon) return "";
  if (/^data:/i.test(icon)) return icon;
  if (/^https?:/i.test(icon)) return icon;
  return "";
}

function zerofanityBuildFaviconCandidates(tab, pageUrls = []) {
  const out = [];
  const add = (url) => {
    const norm = zerofanityNormalizeFaviconUrl(url);
    if (norm && !out.includes(norm)) out.push(norm);
  };
  add(tab?.favIconUrl);
  for (const url of pageUrls) add(url);
  if (tab?.url && /^https?:/i.test(tab.url)) {
    try {
      add(`${new URL(tab.url).origin}/favicon.ico`);
    } catch {
      /* ignore */
    }
  }
  return out;
}

function zerofanityAdvanceFavicon(img) {
  let rest = [];
  try {
    rest = JSON.parse(img.dataset.fallbacks || "[]");
  } catch {
    rest = [];
  }
  if (!rest.length) {
    img.hidden = true;
    return;
  }
  const [next, ...remaining] = rest;
  img.dataset.fallbacks = JSON.stringify(remaining);
  img.hidden = true;
  img.src = next;
  if (img.complete && img.naturalWidth > 0) img.hidden = false;
}

let faviconLoadSeq = 0;

function zerofanityApplySiteFavicon(candidates) {
  const list = candidates.filter(Boolean);
  el.siteFavicon.onerror = () => zerofanityAdvanceFavicon(el.siteFavicon);
  el.siteFavicon.onload = () => {
    el.siteFavicon.hidden = false;
  };
  if (!list.length) {
    el.siteFavicon.hidden = true;
    el.siteFavicon.removeAttribute("src");
    el.siteFavicon.dataset.fallbacks = "[]";
    return;
  }
  const [primary, ...rest] = list;
  el.siteFavicon.dataset.fallbacks = JSON.stringify(rest);
  if (el.siteFavicon.getAttribute("src") !== primary) {
    el.siteFavicon.hidden = true;
    el.siteFavicon.src = primary;
  }
  if (el.siteFavicon.complete && el.siteFavicon.naturalWidth > 0) {
    el.siteFavicon.hidden = false;
  }
}

async function refreshSiteFavicon() {
  const seq = ++faviconLoadSeq;
  let pageUrls = [];
  if (tab?.id != null && siteKey) {
    try {
      const res = await api.tabs.sendMessage(tab.id, { type: "zerofanity-favicon" }, { frameId: 0 });
      if (Array.isArray(res?.urls)) pageUrls = res.urls;
    } catch {
      /* content script may not be ready */
    }
  }
  if (seq !== faviconLoadSeq) return;
  zerofanityApplySiteFavicon(zerofanityBuildFaviconCandidates(tab, pageUrls));
}

function renderSite() {
  const globalOn = settings.enabled !== false;
  const siteOff = siteKey && sitesFromSettings().includes(siteKey);
  const on = globalOn && siteKey && !siteOff;

  el.siteFilter.disabled = !siteKey || !globalOn;
  el.siteFilter.checked = on;

  if (!siteKey) {
    el.siteHost.textContent = "No website in this tab";
    el.siteBadge.classList.add("site-badge--empty");
    el.siteFavicon.hidden = true;
    el.siteFavicon.removeAttribute("src");
    return;
  }

  el.siteHost.textContent = siteKey;
  el.siteBadge.classList.remove("site-badge--empty");

  void refreshSiteFavicon();
}

function render() {
  zerofanityApplyTheme(settings.theme || DEFAULTS.theme);
  el.theme.value = settings.theme || DEFAULTS.theme;
  el.enabled.checked = settings.enabled !== false;
  el.multiwordFilter.checked = settings.multiwordFilter !== false;

  const mode = settings.filterMode === "replace" ? "replace" : "remove";
  for (const input of el.modeInputs) input.checked = input.value === mode;

  const cats = { ...DEFAULTS.categories, ...(settings.categories || {}) };
  for (const input of el.categoryInputs) input.checked = cats[input.dataset.category] !== false;

  renderSite();
}

function renderSites() {
  el.sitesText.value = sitesFromSettings().join("\n");
  el.sitesApply.disabled = true;
  el.sitesRevert.disabled = true;
}

async function save(partial) {
  Object.assign(settings, partial);
  render();
  await zerofanityWriteSettings(partial);
}

async function readTabPageFilterCount(tabId) {
  let total = 0;
  if (api.webNavigation?.getAllFrames) {
    const frames = await api.webNavigation.getAllFrames({ tabId });
    for (const frame of frames) {
      try {
        const res = await api.tabs.sendMessage(
          tabId,
          { type: "zerofanity-stats" },
          { frameId: frame.frameId },
        );
        if (res && typeof res.count === "number") total += res.count;
      } catch {
        /* frame may not host the content script */
      }
    }
    return total;
  }
  const res = await api.tabs.sendMessage(tabId, { type: "zerofanity-stats" }, { frameId: 0 });
  return res && typeof res.count === "number" ? res.count : 0;
}

async function refreshStats() {
  el.totalCount.textContent = zerofanityFormatCount(await zerofanityReadTotal());
  if (!tab?.id || !siteKey) {
    el.pageCount.textContent = "—";
    return;
  }
  try {
    el.pageCount.textContent = zerofanityFormatCount(await readTabPageFilterCount(tab.id));
  } catch {
    el.pageCount.textContent = "—";
  }
}

async function refreshAccess() {
  const ok = await zerofanityHasHostAccess();
  el.permCard.hidden = ok;
  return ok;
}

async function loadListCounts() {
  try {
    const res = await fetch(api.runtime.getURL("data/blacklist.enc.json"));
    const data = await zerofanityDecryptBlacklist(await res.json());
    let total = 0;
    for (const [category, words] of Object.entries(data.words || {})) {
      const n = Array.isArray(words) ? words.length : 0;
      total += n;
      const slots = document.querySelectorAll(`[data-count="${category}"]`);
      for (const slot of slots) slot.textContent = `${zerofanityFormatCount(n)} terms`;
    }
    el.listTotal.textContent = `${zerofanityFormatCount(total)} terms total.`;
  } catch {
    el.listTotal.textContent = "";
  }
}

el.grantBtn.addEventListener("click", async () => {
  await zerofanityActivateOnAllSites();
  await refreshAccess();
});

el.siteFilter.addEventListener("change", async () => {
  if (!siteKey) return;
  const sites = new Set(sitesFromSettings());
  const turningOn = el.siteFilter.checked;
  if (turningOn) sites.delete(siteKey);
  else sites.add(siteKey);
  await save({ disabledSites: [...sites].sort() });
  if (!turningOn && tab?.id) {
    await api.tabs.reload(tab.id);
    el.pageCount.textContent = "0";
  } else {
    window.setTimeout(refreshStats, 400);
  }
  if (el.sitesApply.disabled) renderSites();
});

el.enabled.addEventListener("change", () => {
  save({ enabled: el.enabled.checked });
});

el.multiwordFilter.addEventListener("change", () => {
  save({ multiwordFilter: el.multiwordFilter.checked });
});

for (const input of el.modeInputs) {
  input.addEventListener("change", () => {
    if (input.checked) save({ filterMode: input.value });
  });
}

for (const input of el.categoryInputs) {
  input.addEventListener("change", () => {
    const categories = { ...DEFAULTS.categories, ...(settings.categories || {}) };
    categories[input.dataset.category] = input.checked;
    save({ categories });
  });
}

el.theme.addEventListener("change", () => save({ theme: el.theme.value }));

el.resetStats.addEventListener("click", async () => {
  await api.storage.local.set({ totalFiltered: 0 });
  await refreshStats();
});

el.sitesText.addEventListener("input", () => {
  const changed = parseSites(el.sitesText.value).join("\n") !== sitesFromSettings().join("\n");
  el.sitesApply.disabled = !changed;
  el.sitesRevert.disabled = !changed;
});

el.sitesApply.addEventListener("click", async () => {
  await save({ disabledSites: parseSites(el.sitesText.value) });
  renderSites();
  renderSite();
});

el.sitesRevert.addEventListener("click", renderSites);

api.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.totalFiltered) refreshStats();
  if (area !== "sync" && area !== "local") return;
  let touched = false;
  for (const key of ["enabled", "theme", "filterMode", "multiwordFilter", "categories", "disabledSites"]) {
    if (changes[key]) {
      settings[key] = changes[key].newValue;
      touched = true;
    }
  }
  if (touched) {
    render();
    if (changes.disabledSites && el.sitesApply.disabled) renderSites();
  }
});

async function init() {
  const { version } = api.runtime.getManifest();
  const label = version.startsWith("v") ? version : `v${version}`;
  el.version.textContent = label;

  settings = await zerofanityReadSettings();
  render();
  renderSites();

  async function syncActiveTab() {
    tab = await findTargetTab();
    if (tab?.id != null) {
      try {
        tab = await api.tabs.get(tab.id);
      } catch {
        /* query result is enough */
      }
    }
    siteKey = tab?.url && /^https?:/i.test(tab.url) ? zerofanitySiteKey(tab.url) : "";
    renderSite();
  }

  await syncActiveTab();

  if (api.tabs.onUpdated) {
    const onTabUpdated = (tabId, changeInfo, updatedTab) => {
      if (!tab || tab.id !== tabId) return;
      let touched = false;
      if (changeInfo.favIconUrl !== undefined) {
        tab = { ...tab, favIconUrl: changeInfo.favIconUrl || updatedTab.favIconUrl };
        touched = true;
      }
      if (changeInfo.url && /^https?:/i.test(updatedTab.url || "")) {
        tab = updatedTab;
        siteKey = zerofanitySiteKey(updatedTab.url);
        touched = true;
      }
      if (touched) renderSite();
    };
    api.tabs.onUpdated.addListener(onTabUpdated);
  }

  await Promise.all([refreshAccess(), refreshStats(), loadListCounts()]);
  window.setInterval(() => {
    syncActiveTab().catch(() => {});
    refreshStats();
  }, 1500);
}

init().catch((err) => {
  console.error("[ZerøFanity]", err);
});