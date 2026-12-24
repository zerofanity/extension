import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { glob } from "node:fs/promises";
import { dirname, join } from "node:path";
import { strToU8, zipSync } from "fflate";

async function collectExtensionFiles(manifestBytes, globPatterns, cwd, extraFiles = []) {
  const files = {
    "manifest.json": manifestBytes,
  };

  for (const { name, bytes } of extraFiles) {
    files[name] = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  }

  const seen = new Set();
  for (const pattern of globPatterns) {
    for await (const rel of glob(pattern, { cwd, exclude: (p) => p.endsWith(".DS_Store") })) {
      const key = rel.split("\\").join("/");
      if (seen.has(key)) continue;
      seen.add(key);
      const abs = join(cwd, rel);
      if (!statSync(abs).isFile()) continue;
      files[key] = new Uint8Array(readFileSync(abs));
    }
  }

  return files;
}

export async function writeExtensionDir(destDir, manifestBytes, globPatterns, cwd, extraFiles = []) {
  const files = await collectExtensionFiles(manifestBytes, globPatterns, cwd, extraFiles);
  for (const [key, bytes] of Object.entries(files)) {
    const outPath = join(destDir, key);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, bytes);
  }
}

export async function writeExtensionZip(outPath, manifestBytes, globPatterns, cwd, extraFiles = []) {
  const files = await collectExtensionFiles(manifestBytes, globPatterns, cwd, extraFiles);
  const zipped = zipSync(files, { level: 9 });
  writeFileSync(outPath, zipped);
  return zipped.length;
}