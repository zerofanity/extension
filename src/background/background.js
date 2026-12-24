/* global ZEROFANITY_DEFAULTS, importScripts, zerofanityHasHostAccess, zerofanityReloadHttpTabs, zerofanityRegisterContentScript */
/* eslint-disable no-undef */

importScripts("shared/defaults.js", "shared/permissions.js");

const api = typeof browser !== "undefined" ? browser : chrome;
const ZEROFANITY_DEFAULTS = globalThis.ZEROFANITY_DEFAULTS;
const INJECT_FILES = ["content/flash-guard.js", "content/zerofanity.bundle.js"];
const HIDE_CSS =
  "html:not([data-zerofanity-ready]){visibility:hidden!important}html[data-zerofanity-ready]{visibility:visible!important}";

async function readStorageArea() {
  try {
    const data = await api.storage.sync.get(null);
    return { area: api.storage.sync, data };
  } catch {
    try {
      const data = await api.storage.local.get(null);
      return { area: api.storage.local, data };
    } catch {
      return { area: api.storage.local, data: {} };
    }
  }
}

async function ensureDefaults() {
  const { area, data: stored } = await readStorageArea();
  const patch = {};
  if (stored.enabled === undefined) patch.enabled = ZEROFANITY_DEFAULTS.enabled;
  if (stored.theme === undefined) patch.theme = ZEROFANITY_DEFAULTS.theme;
  if (stored.filterMode === undefined) patch.filterMode = ZEROFANITY_DEFAULTS.filterMode;
  if (stored.multiwordFilter === undefined) patch.multiwordFilter = ZEROFANITY_DEFAULTS.multiwordFilter;
  if (stored.disabledSites === undefined) patch.disabledSites = ZEROFANITY_DEFAULTS.disabledSites;
  if (!stored.categories) {
    patch.categories = { ...ZEROFANITY_DEFAULTS.categories };
  } else {
    const categories = { ...stored.categories };
    for (const key of Object.keys(ZEROFANITY_DEFAULTS.categories)) {
      if (categories[key] === undefined) categories[key] = ZEROFANITY_DEFAULTS.categories[key];
    }
    if (JSON.stringify(categories) !== JSON.stringify(stored.categories)) {
      patch.categories = categories;
    }
  }
  if (Object.keys(patch).length > 0) {
    await area.set(patch);
  }
}

async function hideTabEarly(tabId) {
  if (!api.scripting?.insertCSS) return;
  try {
    await api.scripting.insertCSS({
      target: { tabId, allFrames: true },
      css: HIDE_CSS,
    });
  } catch {
    /* tab may not accept injection yet */
  }
}

async function injectTab(tabId) {
  if (!api.scripting?.executeScript) return false;
  await api.scripting.executeScript({
    target: { tabId, allFrames: true },
    files: INJECT_FILES,
  });
  return true;
}

async function tabHasZerofanity(tabId) {
  try {
    const res = await api.tabs.sendMessage(tabId, { type: "zerofanity-ping" });
    return !!(res && res.ready);
  } catch {
    return false;
  }
}

async function ensureTabFiltered(tabId) {
  if (await tabHasZerofanity(tabId)) {
    try {
      await api.tabs.sendMessage(tabId, { type: "zerofanity-apply" });
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    await injectTab(tabId);
  } catch (err) {
    console.warn("[ZerøFanity] inject failed", tabId, err);
  }
}

async function onNavigationStarting(tabId, url) {
  if (!url || !/^https?:/i.test(url)) return;
  if (!(await zerofanityHasHostAccess())) return;
  await hideTabEarly(tabId);
}

async function onTabReady(tabId, url) {
  if (!url || !/^https?:/i.test(url)) return;
  if (!(await zerofanityHasHostAccess())) return;
  await ensureTabFiltered(tabId);
}

async function ensureRegisteredScripts() {
  if (!(await zerofanityHasHostAccess())) return;
  try {
    await zerofanityRegisterContentScript();
  } catch (err) {
    console.warn("[ZerøFanity] registerContentScripts", err);
  }
}

if (api.webNavigation?.onCommitted) {
  api.webNavigation.onCommitted.addListener((details) => {
    if (details.frameId !== 0) return;
    onNavigationStarting(details.tabId, details.url).catch((err) => console.warn("[ZerøFanity]", err));
  });
}

api.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "loading" && tab.url) {
    onNavigationStarting(tabId, tab.url).catch((err) => console.warn("[ZerøFanity]", err));
  }
  if (changeInfo.status !== "complete" || !tab.url) return;
  onTabReady(tabId, tab.url).catch((err) => console.error("[ZerøFanity]", err));
});

api.runtime.onInstalled.addListener((details) => {
  ensureDefaults().catch((err) => console.error("[ZerøFanity]", err));
  if (details.reason === "install" || details.reason === "update") {
    zerofanityHasHostAccess().then(async (granted) => {
      if (granted) {
        await ensureRegisteredScripts();
        await zerofanityReloadHttpTabs();
      } else if (api.runtime.openOptionsPage) {
        try {
          await api.runtime.openOptionsPage();
        } catch (err) {
          console.warn("[ZerøFanity] openOptionsPage", err);
        }
      }
    });
  }
});

api.permissions.onAdded?.addListener(() => {
  ensureRegisteredScripts()
    .then(() => zerofanityReloadHttpTabs())
    .catch((err) => console.error("[ZerøFanity]", err));
});

ensureDefaults()
  .then(() => ensureRegisteredScripts())
  .catch((err) => console.error("[ZerøFanity]", err));