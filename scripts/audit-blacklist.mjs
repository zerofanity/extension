#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { createDecipheriv } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

const encPath = join(SRC, "data", "blacklist.enc.json");
const KEY_PARTS = ["bm9mYW5pdHktYmxhY2ts", "aXN0LXYxLWVtZXJhbGQh", "ISE="];

function decryptPayload() {
  const key = Buffer.from(KEY_PARTS.join(""), "base64");
  const payload = JSON.parse(readFileSync(encPath, "utf8"));
  const buf = Buffer.from(payload.ciphertext, "base64");
  const authTag = buf.subarray(buf.length - 16);
  const encrypted = buf.subarray(0, buf.length - 16);
  const iv = Buffer.from(payload.iv, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  return JSON.parse(plain);
}

function uniqueLower(wordsByCategory) {
  const all = new Set();
  for (const words of Object.values(wordsByCategory)) {
    for (const w of words) {
      const t = String(w).trim().toLowerCase();
      if (t) all.add(t);
    }
  }
  return all;
}

async function main() {
  if (!existsSync(encPath)) {
    console.error("Missing data/blacklist.enc.json");
    process.exit(1);
  }
  const data = decryptPayload();
  const byCat = {};
  for (const [cat, words] of Object.entries(data.words)) {
    byCat[cat] = words.length;
  }
  const ours = uniqueLower(data.words);

  const refUrl =
    "https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/en";
  const refLines = (await fetch(refUrl).then((r) => r.text())).split("\n");
  const ref = new Set(
    refLines.map((l) => l.trim().toLowerCase()).filter((l) => l && !l.startsWith("#"))
  );

  let overlap = 0;
  for (const w of ref) if (ours.has(w)) overlap++;

  console.log(
    JSON.stringify(
      {
        version: data.version,
        entriesByCategory: byCat,
        uniqueTermsCaseInsensitive: ours.size,
        ldnoobwReferenceSize: ref.size,
        ldnoobwTermsPresent: overlap,
        ldnoobwCoveragePct: Number((100 * (overlap / ref.size)).toFixed(1)),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});