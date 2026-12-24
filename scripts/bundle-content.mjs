#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

const parts = [
  "shared/defaults.js",
  "shared/crypto.js",
  "shared/filter.js",
  "content/content.js",
];

const banner = "/* Bundled by scripts/bundle-content.mjs — do not edit */\n";
const body = parts.map((p) => readFileSync(join(SRC, p), "utf8")).join("\n");
const outPath = join(SRC, "content", "zerofanity.bundle.js");
writeFileSync(outPath, banner + body);
console.log(`Wrote ${outPath} (${Buffer.byteLength(body)} bytes)`);