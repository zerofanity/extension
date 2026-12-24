#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createCipheriv, randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(REPO_ROOT, "src");

const sourcePath = process.argv[2] || join(REPO_ROOT, "blacklist.source.json");
const outPath = join(SRC, "data", "blacklist.enc.json");

const KEY_PARTS = ["bm9mYW5pdHktYmxhY2ts", "aXN0LXYxLWVtZXJhbGQh", "ISE="];
const key = Buffer.from(KEY_PARTS.join(""), "base64");
if (key.length !== 32) {
  throw new Error(`Expected 32-byte key, got ${key.length}`);
}

if (!existsSync(sourcePath)) {
  console.error(`Missing source file: ${sourcePath}`);
  console.error("Create blacklist.source.json with shape:");
  console.error(JSON.stringify({ version: 1, words: { mild: [], moderate: [], severe: [] } }, null, 2));
  process.exit(1);
}

const plain = readFileSync(sourcePath, "utf8");
JSON.parse(plain); // validate

const iv = randomBytes(12);
const cipher = createCipheriv("aes-256-gcm", key, iv);
const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
const authTag = cipher.getAuthTag();
const ciphertext = Buffer.concat([encrypted, authTag]);

const payload = {
  v: 1,
  alg: "AES-256-GCM",
  iv: iv.toString("base64"),
  ciphertext: ciphertext.toString("base64"),
};

writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
console.log(`Wrote ${outPath} (${ciphertext.length} bytes ciphertext)`);