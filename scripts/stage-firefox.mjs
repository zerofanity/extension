#!/usr/bin/env node
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stageFirefoxForSigning } from "./package-extension.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const STAGE_DIR = join(REPO_ROOT, "dist", "firefox-stage");

await stageFirefoxForSigning(STAGE_DIR);
console.log(`Staged Firefox add-on at ${STAGE_DIR}`);