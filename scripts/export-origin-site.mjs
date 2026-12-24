#!/usr/bin/env node
/**
 * Build static HTML into site-export/ (publish root for Origin/GitHub Pages).
 * Regenerates docs/ HTML too so the extension repo stays in sync.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const docsDir = path.join(root, "docs");
const exportDir = path.join(root, "site-export");
const assets = ["site.css", "site.js", "hero.js", "filter-demo.js", ".nojekyll"];

function runBuild(outDir) {
  const res = spawnSync("node", ["scripts/build-site-pages.mjs"], {
    cwd: root,
    env: { ...process.env, SITE_OUT_DIR: outDir },
    stdio: "inherit",
  });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

fs.mkdirSync(exportDir, { recursive: true });

for (const dir of [docsDir, exportDir]) {
  runBuild(dir);
}

for (const dir of [docsDir, exportDir]) {
  for (const name of assets) {
    const src = path.join(docsDir, name);
    const dest = path.join(dir, name);
    if (!fs.existsSync(src)) {
      console.error(`Missing asset: ${src}`);
      process.exit(1);
    }
    if (src !== dest) fs.copyFileSync(src, dest);
  }
}

const readme = `# ZerøFanity site

Static marketing site for [ZerøFanity](https://github.com/zerofanity/extension).

## Publish to Cursor Origin

Create the repository (once), then push this folder:

\`\`\`bash
origin repo create nathantendo/zerofanity.github.io --visibility private
origin repo clone nathantendo/zerofanity.github.io
cd zerofanity.github.io
rsync -a --delete /path/to/extension/site-export/ .
git add -A
git commit -m "Update site"
git push -u origin main
\`\`\`

Clone URL: \`https://origin.cursor.com/nathantendo/zerofanity.github.io.git\`

## Rebuild from the extension repo

\`\`\`bash
node scripts/export-origin-site.mjs
\`\`\`
`;

fs.writeFileSync(path.join(exportDir, "README.md"), readme);
console.log(`Site export ready at ${exportDir}/`);