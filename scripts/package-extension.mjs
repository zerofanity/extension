#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strToU8 } from "fflate";
import { buildIcons } from "./build-icons.mjs";
import { writeExtensionDir, writeExtensionZip } from "./zip-extension.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(REPO_ROOT, "src");

const baseManifest = JSON.parse(readFileSync(join(SRC, "manifest.json"), "utf8"));
const version = baseManifest.version ?? "0.0.0";

const releasesDir = join(REPO_ROOT, "releases");
mkdirSync(releasesDir, { recursive: true });

const GLOBS_COMMON = [
  "options/**",
  "content/anti-flash.css",
  "content/flash-guard.js",
  "content/zerofanity.bundle.js",
  "background/**",
  "shared/**",
  "data/**",
];

const ARTIFACTS = [
  {
    id: "firefox",
    filename: `zerofanity-${version}-firefox.xpi`,
    note: "Firefox (MV3); toolbar/about icons are SVG; load via about:debugging or sign for distribution",
  },
  {
    id: "chromium",
    filename: `zerofanity-${version}-chromium.zip`,
    note: "Chromium (Chrome, Edge, Brave); manifest icons are PNG (SVG unsupported)",
  },
];

function sha256File(path) {
  const hash = createHash("sha256");
  hash.update(readFileSync(path));
  return hash.digest("hex");
}

const SVG_ICON = "icons/icon-app-light.svg";

function manifestForArtifact(artifactId) {
  const manifest = structuredClone(baseManifest);
  if (artifactId === "firefox") {
    delete manifest.background.service_worker;
    if (!manifest.background.scripts?.length) {
      manifest.background.scripts = ["background/background.js"];
    }
    manifest.icons = {
      48: SVG_ICON,
      96: SVG_ICON,
      128: SVG_ICON,
    };
    manifest.action.default_icon = {
      16: SVG_ICON,
      32: SVG_ICON,
      48: SVG_ICON,
      96: SVG_ICON,
    };
    return manifest;
  }
  if (artifactId === "chromium") {
    delete manifest.background.scripts;
    manifest.background.service_worker = "background/background.js";
    const png = (size) => `icons/icon-${size}.png`;
    manifest.icons = {
      16: png(16),
      32: png(32),
      48: png(48),
      128: png(128),
    };
    manifest.action.default_icon = {
      16: png(16),
      32: png(32),
      48: png(48),
    };
  }
  return manifest;
}

function globsForArtifact(artifactId) {
  if (artifactId === "firefox") {
    return [
      ...GLOBS_COMMON,
      "icons/icon-app-light.svg",
      "icons/icon-app-dark.svg",
    ];
  }
  return [
    ...GLOBS_COMMON,
    "icons/icon-*.png",
    "icons/icon-app-light.svg",
    "icons/icon-app-dark.svg",
  ];
}

function legalFilesForPackage() {
  const notice = readFileSync(join(REPO_ROOT, "NOTICE"));
  const apache = readFileSync(join(REPO_ROOT, "licenses", "Apache-2.0.txt"));
  return [
    { name: "NOTICE", bytes: notice },
    { name: "licenses/Apache-2.0.txt", bytes: apache },
  ];
}

async function packageZip(outPath, artifactId) {
  const manifest = manifestForArtifact(artifactId);
  const globs = globsForArtifact(artifactId);
  const manifestBytes = strToU8(`${JSON.stringify(manifest, null, 2)}\n`);
  return writeExtensionZip(outPath, manifestBytes, globs, SRC, legalFilesForPackage());
}

export async function stageFirefoxForSigning(outDir) {
  await buildIcons();
  const manifest = manifestForArtifact("firefox");
  const globs = globsForArtifact("firefox");
  const manifestBytes = strToU8(`${JSON.stringify(manifest, null, 2)}\n`);
  mkdirSync(outDir, { recursive: true });
  await writeExtensionDir(outDir, manifestBytes, globs, SRC, legalFilesForPackage());
}

const isMain =
  process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1]);

if (isMain) {
  const checksumLines = [`# ZerøFanity ${version}`, ""];

  await buildIcons();

  for (const artifact of ARTIFACTS) {
    const outPath = join(releasesDir, artifact.filename);
    const bytes = await packageZip(outPath, artifact.id);
    const digest = sha256File(outPath);
    checksumLines.push(`${digest}  ${artifact.filename}`);
    console.log(`Built ${outPath} (${bytes} bytes)`);
    console.log(`  sha256: ${digest}`);
  }

  checksumLines.push("");
  checksumLines.push("# Notes");
  for (const artifact of ARTIFACTS) {
    checksumLines.push(`# ${artifact.filename}: ${artifact.note}`);
  }

  const checksumsPath = join(releasesDir, `SHA256SUMS-${version}.txt`);
  writeFileSync(checksumsPath, `${checksumLines.join("\n")}\n`);
  console.log(`Wrote ${checksumsPath}`);
}