/* global globalThis, browser, chrome */
const zerofanityUiApi = typeof browser !== "undefined" ? browser : chrome;

async function zerofanityReadSettings() {
  try {
    return await zerofanityUiApi.storage.sync.get(null);
  } catch {
    return zerofanityUiApi.storage.local.get(null);
  }
}

async function zerofanityWriteSettings(partial) {
  try {
    await zerofanityUiApi.storage.sync.set(partial);
  } catch {
    await zerofanityUiApi.storage.local.set(partial);
  }
}

async function zerofanityReadTotal() {
  try {
    const { totalFiltered = 0 } = await zerofanityUiApi.storage.local.get("totalFiltered");
    return Number(totalFiltered) || 0;
  } catch {
    return 0;
  }
}

function zerofanityApplyTheme(theme) {
  document.documentElement.dataset.theme = theme || "system";
}

function zerofanitySiteKey(input) {
  let value = String(input || "").trim().toLowerCase();
  if (!value) return "";
  try {
    if (value.includes("://")) value = new URL(value).hostname;
  } catch {
    return "";
  }
  value = value.replace(/^\*\./, "").replace(/\/.*$/, "").replace(/:\d+$/, "");
  value = value.replace(/^www\./, "");
  return /^[a-z0-9.-]+$/.test(value) ? value : "";
}

function zerofanityFormatCount(n) {
  return Number(n || 0).toLocaleString();
}

if (typeof globalThis !== "undefined") {
  globalThis.zerofanityUiApi = zerofanityUiApi;
  globalThis.zerofanityReadSettings = zerofanityReadSettings;
  globalThis.zerofanityWriteSettings = zerofanityWriteSettings;
  globalThis.zerofanityReadTotal = zerofanityReadTotal;
  globalThis.zerofanityApplyTheme = zerofanityApplyTheme;
  globalThis.zerofanitySiteKey = zerofanitySiteKey;
  globalThis.zerofanityFormatCount = zerofanityFormatCount;
}
