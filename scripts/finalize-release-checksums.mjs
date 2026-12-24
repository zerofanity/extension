#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const releasesDir = join(REPO_ROOT, "releases");

const version = JSON.parse(readFileSync(join(REPO_ROOT, "src", "manifest.json"), "utf8")).version;
const checksumsPath = join(releasesDir, `SHA256SUMS-${version}.txt`);

function sha256File(path) {
  const hash = createHash("sha256");
  hash.update(readFileSync(path));
  return hash.digest("hex");
}

function appendChecksum(filename, note) {
  const filePath = join(releasesDir, filename);
  const digest = sha256File(filePath);
  const prior = readFileSync(checksumsPath, "utf8");
  const lines = prior.trimEnd().split("\n");
  const notesIdx = lines.findIndex((line) => line === "# Notes");
  if (notesIdx === -1) {
    lines.push(`${digest}  ${filename}`, "", "# Notes", note);
  } else {
    lines.splice(notesIdx, 0, `${digest}  ${filename}`);
    lines.push(note);
  }
  writeFileSync(checksumsPath, `${lines.join("\n")}\n`);
  console.log(`Updated ${checksumsPath} with ${filename}`);
}

const signedName = `zerofanity-${version}-firefox.signed.xpi`;
appendChecksum(
  signedName,
  `# ${signedName}: Firefox (MV3); Mozilla-signed via AMO (unlisted); install on release Firefox`,
);

const sourceName = `zerofanity-${version}-source.zip`;
if (existsSync(join(releasesDir, sourceName))) {
  appendChecksum(
    sourceName,
    `# ${sourceName}: Tracked source from git; build with npm ci && npm run build`,
  );
}