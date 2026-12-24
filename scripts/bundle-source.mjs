#!/usr/bin/env node
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const releasesDir = join(REPO_ROOT, "releases");

const version = JSON.parse(readFileSync(join(REPO_ROOT, "src", "manifest.json"), "utf8")).version;
const filename = `zerofanity-${version}-source.zip`;
const outPath = join(releasesDir, filename);
const prefix = `zerofanity-${version}/`;

mkdirSync(releasesDir, { recursive: true });

execSync(
  `git archive --format=zip --prefix=${JSON.stringify(prefix)} -o ${JSON.stringify(outPath)} HEAD`,
  { cwd: REPO_ROOT, stdio: "inherit" },
);

console.log(`Wrote ${outPath}`);