/* global globalThis, browser, chrome */
const ZEROFANITY_HOST_ACCESS = { origins: ["<all_urls>"] };

async function zerofanityApi() {
  return typeof browser !== "undefined" ? browser : chrome;
}

async function zerofanityHasHostAccess() {
  const api = await zerofanityApi();
  if (!api.permissions?.contains) return true;
  try {
    return await api.permissions.contains(ZEROFANITY_HOST_ACCESS);
  } catch {
    return false;
  }
}

async function zerofanityRequestHostAccess() {
  const api = await zerofanityApi();
  if (!api.permissions?.request) return false;
  try {
    return await api.permissions.request(ZEROFANITY_HOST_ACCESS);
  } catch (err) {
    console.error("[ZerøFanity] permission request failed", err);
    return false;
  }
}

async function zerofanityRegisterContentScript() {
  const api = await zerofanityApi();
  if (!api.scripting?.registerContentScripts) return false;
  try {
    await api.scripting.unregisterContentScripts({ ids: ["zerofanity-hide-css", "zerofanity-filter"] });
  } catch {
    /* first run */
  }
  await api.scripting.registerContentScripts([
    {
      id: "zerofanity-hide-css",
      css: ["content/anti-flash.css"],
      matches: ["<all_urls>"],
      runAt: "document_start",
      allFrames: true,
      persistAcrossSessions: true,
    },
    {
      id: "zerofanity-filter",
      js: ["content/flash-guard.js", "content/zerofanity.bundle.js"],
      matches: ["<all_urls>"],
      runAt: "document_start",
      allFrames: true,
      persistAcrossSessions: true,
    },
  ]);
  return true;
}

async function zerofanityReloadHttpTabs() {
  const api = await zerofanityApi();
  if (!api.tabs?.query) return;
  const tabs = await api.tabs.query({});
  for (const tab of tabs) {
    if (tab.id && tab.url && /^https?:/i.test(tab.url)) {
      try {
        await api.tabs.reload(tab.id);
      } catch {
        /* tab may be gone */
      }
    }
  }
}

async function zerofanityActivateOnAllSites() {
  const granted = await zerofanityRequestHostAccess();
  if (!granted) return false;
  await zerofanityRegisterContentScript();
  await zerofanityReloadHttpTabs();
  return true;
}

if (typeof globalThis !== "undefined") {
  globalThis.zerofanityHasHostAccess = zerofanityHasHostAccess;
  globalThis.zerofanityRegisterContentScript = zerofanityRegisterContentScript;
  globalThis.zerofanityReloadHttpTabs = zerofanityReloadHttpTabs;
  globalThis.zerofanityActivateOnAllSites = zerofanityActivateOnAllSites;
}