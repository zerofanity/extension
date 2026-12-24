#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { createDecipheriv } from "node:crypto";
import { pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

const KEY_PARTS = ["bm9mYW5pdHktYmxhY2ts", "aXN0LXYxLWVtZXJhbGQh", "ISE="];
const key = Buffer.from(KEY_PARTS.join(""), "base64");
const payload = JSON.parse(readFileSync(join(SRC, "data/blacklist.enc.json"), "utf8"));
const iv = Buffer.from(payload.iv, "base64");
const data = Buffer.from(payload.ciphertext, "base64");
const tag = data.subarray(data.length - 16);
const enc = data.subarray(0, data.length - 16);
const decipher = createDecipheriv("aes-256-gcm", key, iv);
decipher.setAuthTag(tag);
const { words } = JSON.parse(Buffer.concat([decipher.update(enc), decipher.final()]).toString());

await import(pathToFileURL(join(SRC, "shared/defaults.js")).href);
await import(pathToFileURL(join(SRC, "shared/filter.js")).href);

const categories = { mild: true, moderate: true, severe: true };
let failed = 0;

const fixtureWords = { mild: ["xyzzy"], moderate: ["quux"], severe: [] };
const fixtureCompiled = globalThis.zerofanityCompilePatterns(fixtureWords, categories);

const removeCases = [
  ["This is xyzzy today", "This is today"],
  ["What the quux!", "What the "],
  ["classic design", "classic design"],
];

const replaceCases = [
  ["This is xyzzy today", "This is **** today"],
  ["What the quux!", "What the ****"],
];

for (const [input, expected] of removeCases) {
  const got = globalThis.zerofanityFilterText(input, fixtureCompiled, "remove", undefined, true);
  if (got !== expected) {
    console.error("FAIL remove fixture case");
    failed++;
  }
}

const multiStats = { count: 0 };
globalThis.zerofanityFilterText("xyzzy and quux", fixtureCompiled, "remove", multiStats, true);
if (multiStats.count !== 2) {
  console.error(`FAIL match stats count (expected 2, got ${multiStats.count})`);
  failed++;
}
for (const [input, expected] of replaceCases) {
  const got = globalThis.zerofanityFilterText(input, fixtureCompiled, "replace", undefined, true);
  if (got !== expected) {
    console.error("FAIL replace fixture case");
    failed++;
  }
}

const miniCompiled = {
  regexes: [],
  canonicalSet: new Set(["xyzzy"]),
  embedWords: ["xyzzy"],
};

const multiOn = [
  ["whatXyzzyNow", "whatNow"],
  ["what-xyzzy-now", "what--now"],
  ["whatxyzzynow", "whatxyzzynow"],
  ["classic design", "classic design"],
];
const multiOff = [
  ["whatxyzzynow", "whatxyzzynow"],
  ["whatXyzzyNow", "whatXyzzyNow"],
  ["what-xyzzy-now", "what-xyzzy-now"],
];

for (const [input, expected] of multiOn) {
  const got = globalThis.zerofanityFilterText(input, miniCompiled, "remove", undefined, true);
  if (got !== expected) {
    console.error("FAIL multiword on fixture case");
    failed++;
  }
}
for (const [input, expected] of multiOff) {
  const got = globalThis.zerofanityFilterText(input, miniCompiled, "remove", undefined, false);
  if (got !== expected) {
    console.error("FAIL multiword off fixture case");
    failed++;
  }
}

const encCount = Object.values(words).reduce((n, bucket) => n + (bucket?.length || 0), 0);
if (encCount < 1) {
  console.error("FAIL encrypted list has no terms");
  failed++;
}
const encCompiled = globalThis.zerofanityCompilePatterns(words, categories);
if (!encCompiled.regexes?.length && !encCompiled.canonicalSet?.size) {
  console.error("FAIL encrypted list did not compile any matchers");
  failed++;
}

if (failed) process.exit(1);
const caseCount = removeCases.length + replaceCases.length + multiOn.length + multiOff.length;
console.log(`filter-selftest: ${caseCount} fixture cases passed; encrypted list OK (${encCount} terms)`);