/* Bundled by scripts/bundle-content.mjs — do not edit */
/* global globalThis */
const ZEROFANITY_DEFAULTS = {
  enabled: true,
  theme: "system",
  filterMode: "remove",
  multiwordFilter: false,
  disabledSites: [],
  categories: {
    mild: true,
    moderate: true,
    severe: true,
  },
};

if (typeof globalThis !== "undefined") {
  globalThis.ZEROFANITY_DEFAULTS = ZEROFANITY_DEFAULTS;
}
/* global globalThis */

const ZEROFANITY_KEY_PARTS = ["bm9mYW5pdHktYmxhY2ts", "aXN0LXYxLWVtZXJhbGQh", "ISE="];

async function zerofanityImportKey() {
  const raw = ZEROFANITY_KEY_PARTS.join("");
  const keyBytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]);
}

async function zerofanityDecryptBlacklist(payload) {
  const key = await zerofanityImportKey();
  const iv = Uint8Array.from(atob(payload.iv), (c) => c.charCodeAt(0));
  const ciphertext = Uint8Array.from(atob(payload.ciphertext), (c) => c.charCodeAt(0));
  const plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  const text = new TextDecoder().decode(plainBuffer);
  return JSON.parse(text);
}

if (typeof globalThis !== "undefined") {
  globalThis.zerofanityImportKey = zerofanityImportKey;
  globalThis.zerofanityDecryptBlacklist = zerofanityDecryptBlacklist;
}
/* global globalThis */
const ZEROFANITY_SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEXTAREA",
  "INPUT",
  "SELECT",
  "OPTION",
  "CODE",
  "PRE",
  "SVG",
  "MATH",
]);

const ZEROFANITY_REGEX_CHUNK = 60;
/** Shorter substrings inside longer tokens cause false positives (e.g. classic). */
const ZEROFANITY_EMBED_MIN_LEN = 4;

let zerofanityTokenRe = null;
let zerofanityCompiled = null;
let zerofanityLastConfigKey = "";

function zerofanityObfuscatedTokenRegex() {
  if (zerofanityTokenRe) return zerofanityTokenRe;
  try {
    zerofanityTokenRe = new RegExp("[\\p{L}\\p{N}@$#!*+\\-_.]+", "gu");
  } catch {
    zerofanityTokenRe = /[a-zA-Z0-9@$#!*+\-_.]+/g;
  }
  return zerofanityTokenRe;
}

function zerofanityEscapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function zerofanityCanonicalize(token) {
  return zerofanityCanonicalMap(token).canonical;
}

function zerofanityCanonicalMap(token) {
  
  let chars = [];
  
  let map = [];
  for (let i = 0; i < token.length; i++) {
    chars.push(token[i].toLowerCase());
    map.push(i);
  }

  const drop = (pred) => {
    const nc = [];
    const nm = [];
    for (let i = 0; i < chars.length; i++) {
      if (!pred(chars[i])) {
        nc.push(chars[i]);
        nm.push(map[i]);
      }
    }
    chars = nc;
    map = nm;
  };
  const subs = (from, to) => {
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === from) chars[i] = to;
    }
  };

  drop((c) => c === "*" || c === "!");
  subs("0", "o");
  subs("1", "i");
  subs("3", "e");
  subs("4", "a");
  subs("5", "s");
  subs("7", "t");
  subs("8", "b");
  subs("@", "a");
  subs("$", "s");
  drop((c) => !/[a-z0-9]/.test(c));

  return { canonical: chars.join(""), map };
}

function zerofanityRangesOverlap(a, b) {
  return a.start < b.end && b.start < a.end;
}

function zerofanityPickEmbeddedMatches(matches) {
  const sorted = [...matches].sort((a, b) => b.len - a.len || a.start - b.start);
  
  const picked = [];
  for (const m of sorted) {
    if (picked.some((p) => zerofanityRangesOverlap(p, m))) continue;
    picked.push(m);
  }
  return picked.sort((a, b) => b.start - a.start);
}

function zerofanityOrigSpanForMatch(token, map, match) {
  if (!map.length || match.start >= map.length) return null;
  const endIdx = Math.min(match.end, map.length) - 1;
  const startOrig = map[match.start];
  const endOrig = map[endIdx] + 1;
  return { startOrig, endOrig };
}

function zerofanityFilterToken(token, canonicalSet, embedWords, filterMode, multiword, stats) {
  const { canonical, map } = zerofanityCanonicalMap(token);
  if (!canonical) return token;

  if (canonicalSet.has(canonical)) {
    if (stats) stats.count++;
    return zerofanityApplyReplacement(token, filterMode);
  }

  if (!multiword || !embedWords.length || canonical.length <= ZEROFANITY_EMBED_MIN_LEN) return token;

  
  const candidates = [];
  for (const word of embedWords) {
    if (word.length >= canonical.length) continue;
    let pos = 0;
    while ((pos = canonical.indexOf(word, pos)) !== -1) {
      candidates.push({ start: pos, end: pos + word.length, len: word.length });
      pos += 1;
    }
  }
  if (!candidates.length) return token;

  const picked = zerofanityPickEmbeddedMatches(candidates);
  let out = token;
  for (const m of picked) {
    const span = zerofanityOrigSpanForMatch(token, map, m);
    if (!span) continue;
    const { startOrig, endOrig } = span;
    if (!zerofanityCompoundSpanBoundary(token, startOrig, endOrig)) continue;
    const piece = zerofanityApplyReplacement(token.slice(startOrig, endOrig), filterMode);
    if (stats) stats.count++;
    out = out.slice(0, startOrig) + piece + out.slice(endOrig);
  }
  return out;
}

function zerofanityIsPlainWord(term) {
  if (!term || /\s/.test(term)) return false;
  try {
    return /^[\p{L}\p{M}\p{N}]+$/u.test(term);
  } catch {
    return /^[a-zA-Z0-9]+$/.test(term);
  }
}

function zerofanityIsLetter(ch) {
  if (!ch) return false;
  try {
    return /\p{L}/u.test(ch);
  } catch {
    return /[a-zA-Z]/.test(ch);
  }
}

function zerofanityIsLowerLetter(ch) {
  if (!ch) return false;
  try {
    return /\p{Ll}/u.test(ch);
  } catch {
    return /[a-z]/.test(ch);
  }
}

function zerofanityIsUpperLetter(ch) {
  if (!ch) return false;
  try {
    return /\p{Lu}/u.test(ch);
  } catch {
    return /[A-Z]/.test(ch);
  }
}

/** Embedded / compound spans need a non-letter separator or camelCase boundary. */
function zerofanityCompoundSpanBoundary(token, startOrig, endOrig) {
  if (startOrig > 0) {
    const prev = token[startOrig - 1];
    const cur = token[startOrig];
    const startOk =
      !zerofanityIsLetter(prev) ||
      (zerofanityIsLetter(prev) &&
        zerofanityIsLetter(cur) &&
        zerofanityIsLowerLetter(prev) &&
        zerofanityIsUpperLetter(cur));
    if (!startOk) return false;
  }
  if (endOrig < token.length) {
    const last = token[endOrig - 1];
    const next = token[endOrig];
    const endOk =
      !zerofanityIsLetter(next) ||
      (zerofanityIsLetter(last) &&
        zerofanityIsLetter(next) &&
        zerofanityIsLowerLetter(last) &&
        zerofanityIsUpperLetter(next));
    if (!endOk) return false;
  }
  return true;
}

/**
 * Multi-word blacklist entries: only match with non-letter gaps or camelCase joins.
 * @param {string[]} parts
 */
function zerofanityCompoundPhrasePattern(parts) {
  const esc = parts.map(zerofanityEscapeRegex);
  if (esc.length < 2) return esc[0] ?? "";
  
  const joins = [];
  for (let i = 0; i < esc.length - 1; i++) {
    joins.push("(?:\\P{L}+|(?<=\\p{Ll})(?=\\p{Lu}))");
  }
  return esc.reduce((acc, part, i) => acc + (i ? joins[i - 1] : "") + part, "");
}

function zerofanityBuildRegexChunks(terms) {
  if (!terms.length) return [];
  const sorted = [...terms].sort((a, b) => b.length - a.length);
  const regexes = [];
  for (let i = 0; i < sorted.length; i += ZEROFANITY_REGEX_CHUNK) {
    const slice = sorted.slice(i, i + ZEROFANITY_REGEX_CHUNK);
    const body = slice.map(zerofanityEscapeRegex).join("|");
    try {
      regexes.push(new RegExp(`(?<!\\p{L})(${body})(?!\\p{L})`, "giu"));
    } catch {
      try {
        regexes.push(new RegExp(`\\b(${body})\\b`, "gi"));
      } catch (err) {
        console.warn("[ZerøFanity] Skipping regex chunk", i / ZEROFANITY_REGEX_CHUNK, err);
      }
    }
  }
  return regexes;
}

function zerofanityCompilePatterns(wordsByCategory, categories) {
  const configKey = JSON.stringify(categories);
  if (zerofanityCompiled && zerofanityLastConfigKey === configKey) {
    return zerofanityCompiled;
  }

  
  const canonicalSet = new Set();
  
  const regexTerms = [];

  for (const [category, enabled] of Object.entries(categories)) {
    if (!enabled) continue;
    const words = wordsByCategory[category];
    if (!words || words.length === 0) continue;
    for (const word of words) {
      const w = String(word).trim();
      if (!w) continue;
      if (zerofanityIsPlainWord(w)) {
        canonicalSet.add(zerofanityCanonicalize(w));
      } else if (/\s/.test(w)) {
        const parts = w.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
          regexTerms.push(zerofanityCompoundPhrasePattern(parts));
        } else {
          regexTerms.push(w);
        }
      } else {
        regexTerms.push(w);
      }
    }
  }

  const embedWords = [...canonicalSet]
    .filter((w) => w.length >= ZEROFANITY_EMBED_MIN_LEN)
    .sort((a, b) => b.length - a.length);

  zerofanityCompiled = {
    regexes: zerofanityBuildRegexChunks(regexTerms),
    canonicalSet,
    embedWords,
  };
  zerofanityLastConfigKey = configKey;
  return zerofanityCompiled;
}

function zerofanityNormalizeMode(mode) {
  return mode === "replace" ? "replace" : "remove";
}

function zerofanityApplyReplacement(match, mode) {
  const m = zerofanityNormalizeMode(mode);
  if (m === "replace") {
    return "****";
  }
  return "";
}

/** Collapse gaps left after removing words/phrases. */
function zerofanityNormalizeSpacing(text) {
  return text.replace(/[^\S\n\r]+/g, " ");
}

function zerofanityFilterText(text, compiled, mode, stats, multiword) {
  const filterMode = zerofanityNormalizeMode(mode);
  const embedOn = multiword !== false;
  let out = text;
  let changed = false;
  for (const re of compiled.regexes) {
    re.lastIndex = 0;
    const next = out.replace(re, (match) => {
      if (stats) stats.count++;
      return zerofanityApplyReplacement(match, filterMode);
    });
    if (next !== out) changed = true;
    out = next;
  }
  if (compiled.canonicalSet.size) {
    const tokenRe = zerofanityObfuscatedTokenRegex();
    tokenRe.lastIndex = 0;
    const next = out.replace(tokenRe, (token) => {
      const filtered = zerofanityFilterToken(
        token,
        compiled.canonicalSet,
        compiled.embedWords || [],
        filterMode,
        embedOn,
        stats,
      );
      if (filtered !== token) changed = true;
      return filtered;
    });
    out = next;
  }
  if (!changed) return out;
  return filterMode === "remove" ? zerofanityNormalizeSpacing(out) : out;
}

function zerofanityShouldSkipNode(node) {
  let el = node.parentElement;
  while (el) {
    if (ZEROFANITY_SKIP_TAGS.has(el.tagName)) return true;
    if (el.isContentEditable) return true;
    if (el.getAttribute?.("data-zerofanity") === "ignore") return true;
    el = el.parentElement;
  }
  return false;
}

function zerofanityFilterTree(root, compiled, mode, multiword) {
  if (!compiled.regexes.length && !compiled.canonicalSet.size) return 0;
  const filterMode = zerofanityNormalizeMode(mode);
  const stats = { count: 0 };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      if (zerofanityShouldSkipNode(node)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const toUpdate = [];
  let n;
  while ((n = walker.nextNode())) {
    const original = n.nodeValue;
    const filtered = zerofanityFilterText(original, compiled, filterMode, stats, multiword);
    if (filtered !== original) toUpdate.push({ node: n, filtered });
  }
  for (const { node, filtered } of toUpdate) {
    node.nodeValue = filtered;
  }
  return stats.count;
}

if (typeof globalThis !== "undefined") {
  globalThis.ZEROFANITY_SKIP_TAGS = ZEROFANITY_SKIP_TAGS;
  globalThis.zerofanityCompilePatterns = zerofanityCompilePatterns;
  globalThis.zerofanityFilterTree = zerofanityFilterTree;
  globalThis.zerofanityFilterText = zerofanityFilterText;
  globalThis.zerofanityCanonicalize = zerofanityCanonicalize;
}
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