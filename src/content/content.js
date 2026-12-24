(function nfRevealSetup() {
  const doc = document.documentElement;
  globalThis.__zerofanityReveal = function () {
    try {
      doc?.setAttribute("data-zerofanity-ready", "1");
    } catch {
      /* ignore */
    }
  };
  window.setTimeout(globalThis.__zerofanityReveal, 5000);
})();

const nfApi = globalThis;
const nfDefaults = nfApi.ZEROFANITY_DEFAULTS;
const nfDecrypt = nfApi.zerofanityDecryptBlacklist;
const nfCompile = nfApi.zerofanityCompilePatterns;
const nfFilterTree = nfApi.zerofanityFilterTree;

function nfCollectRoots(node, out) {
  if (!node) return;
  out.push(node);
  const elements = node.querySelectorAll ? node.querySelectorAll("*") : [];
  for (const el of elements) {
    if (el.shadowRoot) out.push(el.shadowRoot);
  }
}

function nfMarkActive() {
  try {
    document.documentElement.setAttribute("data-zerofanity-active", "1");
  } catch {
    /* ignore */
  }
  globalThis.__zerofanityReveal?.();
}

if (!nfDefaults || !nfDecrypt || !nfCompile || !nfFilterTree) {
  console.error("[ZerøFanity] Content script bundle incomplete — filtering disabled.");
} else if (globalThis.__zerofanityInstalled) {
  globalThis.__zerofanityApply?.();
} else {
  globalThis.__zerofanityInstalled = true;
  const api = typeof browser !== "undefined" ? browser : chrome;

  let wordsByCategory = null;
  let settings = {
    enabled: nfDefaults.enabled,
    theme: nfDefaults.theme,
    categories: { ...nfDefaults.categories },
    filterMode: nfDefaults.filterMode === "replace" ? "replace" : "remove",
    multiwordFilter: nfDefaults.multiwordFilter !== false,
    disabledSites: [],
  };
  let observer = null;
  let applyScheduled = false;
  let started = false;
  let tickTimer = null;
  let pageCount = 0;
  let flushTimer = null;

  function pageHostname() {
    try {
      if (window.top === window) return location.hostname;
      return window.top.location.hostname;
    } catch {
      const anc = location.ancestorOrigins;
      const origin = anc && anc.length ? anc[anc.length - 1] : document.referrer;
      try {
        return new URL(origin).hostname;
      } catch {
        return location.hostname;
      }
    }
  }

  function siteDisabled() {
    const host = pageHostname().toLowerCase();
    if (!host) return false;
    return settings.disabledSites.some((site) => host === site || host.endsWith(`.${site}`));
  }

  function filteringActive() {
    return settings.enabled && !siteDisabled();
  }

  function pageStatsKey() {
    try {
      const u = new URL(location.href);
      u.hash = "";
      return u.href;
    } catch {
      return location.href;
    }
  }

  let trackedPageUrl = pageStatsKey();
  let pendingInstallDelta = 0;

  function resetPageCountIfNavigated() {
    const key = pageStatsKey();
    if (key === trackedPageUrl) return;
    trackedPageUrl = key;
    pageCount = 0;
  }

  async function flushInstallTotal() {
    const delta = pendingInstallDelta;
    if (!delta) return;
    pendingInstallDelta = 0;
    try {
      const data = await api.storage.local.get(["totalFiltered"]);
      await api.storage.local.set({
        totalFiltered: (Number(data.totalFiltered) || 0) + delta,
      });
    } catch {
      pendingInstallDelta += delta;
    }
  }

  function scheduleInstallTotalSync() {
    if (flushTimer) return;
    flushTimer = window.setTimeout(() => {
      flushTimer = null;
      flushInstallTotal().catch(() => {});
    }, 500);
  }

  function recordMatches(n) {
    if (!n) return;
    pageCount += n;
    pendingInstallDelta += n;
    scheduleInstallTotalSync();
  }

  async function readStorage() {
    try {
      return await api.storage.sync.get(null);
    } catch {
      try {
        return await api.storage.local.get(null);
      } catch {
        return {};
      }
    }
  }

  async function loadEncryptedBlacklist() {
    const url = api.runtime.getURL("data/blacklist.enc.json");
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load blacklist: ${res.status}`);
    const payload = await res.json();
    const data = await nfDecrypt(payload);
    wordsByCategory = data.words;
  }

  function mergeSettings(stored) {
    const enabled = stored?.enabled;
    return {
      enabled: enabled === undefined ? true : enabled !== false,
      theme: stored?.theme ?? nfDefaults.theme,
      categories: {
        mild: stored?.categories?.mild ?? nfDefaults.categories.mild,
        moderate: stored?.categories?.moderate ?? nfDefaults.categories.moderate,
        severe: stored?.categories?.severe ?? nfDefaults.categories.severe,
      },
      filterMode:
        stored?.filterMode === "replace" || stored?.filterMode === "remove"
          ? stored.filterMode
          : nfDefaults.filterMode === "replace"
            ? "replace"
            : "remove",
      disabledSites: Array.isArray(stored?.disabledSites)
        ? stored.disabledSites.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
        : [],
      multiwordFilter:
        stored?.multiwordFilter === undefined
          ? nfDefaults.multiwordFilter !== false
          : stored.multiwordFilter !== false,
    };
  }

  async function loadSettings() {
    settings = mergeSettings(await readStorage());
  }

  function scheduleApply() {
    if (applyScheduled) return;
    applyScheduled = true;
    requestAnimationFrame(() => {
      applyScheduled = false;
      applyFilter();
    });
  }

  function zerofanityCollectFilterRoots() {
    const roots = [];
    const base = document.body || document.documentElement;
    if (!base) return roots;
    nfCollectRoots(base, roots);
    return roots;
  }

  function applyFilter() {
    resetPageCountIfNavigated();
    if (!filteringActive() || !wordsByCategory) {
      globalThis.__zerofanityReveal?.();
      return false;
    }
    let compiled;
    try {
      compiled = nfCompile(wordsByCategory, settings.categories);
    } catch (err) {
      console.error("[ZerøFanity] Could not compile filters", err);
      globalThis.__zerofanityReveal?.();
      return false;
    }
    if (!compiled.regexes.length && !compiled.canonicalSet.size) return false;
    for (const root of zerofanityCollectFilterRoots()) {
      recordMatches(nfFilterTree(root, compiled, settings.filterMode, settings.multiwordFilter));
    }
    nfMarkActive();
    return true;
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(() => {
      if (filteringActive()) scheduleApply();
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }

  function startInterval() {
    if (tickTimer) return;
    tickTimer = window.setInterval(() => {
      if (filteringActive() && wordsByCategory) applyFilter();
    }, 2000);
  }

  async function init() {
    if (started) {
      scheduleApply();
      return;
    }
    try {
      await Promise.all([loadEncryptedBlacklist(), loadSettings()]);
      started = true;
      if (!filteringActive()) {
        globalThis.__zerofanityReveal?.();
        return;
      }
      applyFilter();
      startObserver();
      startInterval();
      window.setTimeout(applyFilter, 500);
      window.setTimeout(applyFilter, 2000);
    } catch (err) {
      console.error("[ZerøFanity]", err);
      globalThis.__zerofanityReveal?.();
    }
  }

  function pageFaviconUrls() {
    const out = [];
    const add = (href) => {
      if (!href) return;
      try {
        out.push(new URL(href, document.baseURI).href);
      } catch {
        /* ignore */
      }
    };
    for (const link of document.querySelectorAll(
      'link[rel~="icon" i], link[rel="shortcut icon" i], link[rel="apple-touch-icon" i]'
    )) {
      add(link.getAttribute("href"));
    }
    add("/favicon.ico");
    return [...new Set(out)];
  }

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "zerofanity-favicon") {
      sendResponse({ urls: pageFaviconUrls() });
      return true;
    }
    if (message?.type === "zerofanity-ping") {
      sendResponse({
        ready: started && !!wordsByCategory,
        enabled: settings.enabled,
      });
      return true;
    }
    if (message?.type === "zerofanity-stats") {
      sendResponse({
        ready: started && !!wordsByCategory,
        active: filteringActive(),
        count: pageCount,
      });
      return true;
    }
    if (message?.type === "zerofanity-apply") {
      scheduleApply();
      sendResponse({ ok: true });
      return true;
    }
    return false;
  });

  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" && area !== "local") return;
    if (
      changes.enabled ||
      changes.categories ||
      changes.filterMode ||
      changes.multiwordFilter ||
      changes.disabledSites
    ) {
      loadSettings().then(() => {
        startObserver();
        startInterval();
        scheduleApply();
      });
    }
  });

  function boot() {
    init();
    window.addEventListener("pageshow", () => scheduleApply(), { passive: true });
    window.addEventListener("popstate", () => resetPageCountIfNavigated(), { passive: true });
    window.addEventListener("hashchange", () => resetPageCountIfNavigated(), { passive: true });
  }

  globalThis.__zerofanityApply = () => scheduleApply();

  boot();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => scheduleApply(), { once: true });
  }
}