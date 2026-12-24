#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BADWORDS_LIST_URL = "https://unpkg.com/badwords-list@2.0.1-4/dist/array.js";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const sourcePath = join(REPO_ROOT, "blacklist.source.json");

const SOURCES = {
  profanityListJson:
    "https://raw.githubusercontent.com/dsojevic/profanity-list/main/en.json",
  ldnoobwEn:
    "https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/en",
  googleProfanityEn:
    "https://raw.githubusercontent.com/coffee-and-fun/google-profanity-words/main/data/en.txt",
};

const SEVERITY_TO_BUCKET = {
  1: "mild",
  2: "moderate",
  3: "severe",
  4: "severe",
};

function normalizeTerm(line) {
  const t = line.trim();
  if (!t || t.startsWith("#")) return null;
  if (t.length > 120) return null;
  return t;
}

function addTerm(bucketTerms, term, bucket) {
  const n = normalizeTerm(term);
  if (!n) return;
  if (!bucketTerms.has(bucket)) bucketTerms.set(bucket, new Set());
  bucketTerms.get(bucket).add(n);
}

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function main() {
  
  const bucketTerms = new Map([
    ["mild", new Set()],
    ["moderate", new Set()],
    ["severe", new Set()],
  ]);

  const stats = {
    profanityListEntries: 0,
    profanityListVariants: 0,
    ldnoobw: 0,
    googleProfanity: 0,
    badwordsList: 0,
  };

  const jsonText = await fetchText(SOURCES.profanityListJson);
  const entries = Object.values(JSON.parse(jsonText));
  stats.profanityListEntries = entries.length;
  for (const entry of entries) {
    const bucket = SEVERITY_TO_BUCKET[entry.severity] ?? "severe";
    const variants = String(entry.match || entry.id || "")
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    stats.profanityListVariants += variants.length;
    for (const v of variants) addTerm(bucketTerms, v, bucket);
  }

  const ldLines = (await fetchText(SOURCES.ldnoobwEn)).split("\n");
  for (const line of ldLines) {
    const n = normalizeTerm(line);
    if (!n) continue;
    stats.ldnoobw++;
    if (![...bucketTerms.values()].some((set) => set.has(n))) {
      addTerm(bucketTerms, n, "severe");
    }
  }

  const googleLines = (await fetchText(SOURCES.googleProfanityEn)).split("\n");
  for (const line of googleLines) {
    const n = normalizeTerm(line);
    if (!n) continue;
    stats.googleProfanity++;
    if (![...bucketTerms.values()].some((set) => set.has(n))) {
      addTerm(bucketTerms, n, "severe");
    }
  }

  const { array: badwordsArray } = await import(BADWORDS_LIST_URL);

  for (const w of badwordsArray) {
    stats.badwordsList++;
    if (![...bucketTerms.values()].some((set) => set.has(w))) {
      addTerm(bucketTerms, w, "moderate");
    }
  }

  const words = {
    mild: [...bucketTerms.get("mild")].sort((a, b) => a.localeCompare(b)),
    moderate: [...bucketTerms.get("moderate")].sort((a, b) => a.localeCompare(b)),
    severe: [...bucketTerms.get("severe")].sort((a, b) => a.localeCompare(b)),
  };

  const payload = { version: 1, words };
  writeFileSync(sourcePath, JSON.stringify(payload, null, 2) + "\n");

  const summary = {
    mild: words.mild.length,
    moderate: words.moderate.length,
    severe: words.severe.length,
    total: words.mild.length + words.moderate.length + words.severe.length,
    sources: stats,
  };
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});