#!/usr/bin/env node
import { Resvg } from "@resvg/resvg-js";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  appIconDarkSvg,
  appIconLightSvg,
  ensureIconFont,
  syncDashLogoHtml,
} from "./generate-app-icon-svg.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(REPO_ROOT, "src");

const CHROMIUM_PNG_SIZES = [16, 32, 48, 96, 128];

function rasterizeSvgString(svg, size, outPath) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: size },
  });
  writeFileSync(outPath, resvg.render().asPng());
}

export async function buildIcons() {
  await ensureIconFont();
  mkdirSync(join(SRC, "icons"), { recursive: true });
  const APP_ICON_LIGHT = appIconLightSvg();
  const APP_ICON_DARK = appIconDarkSvg();
  writeFileSync(join(SRC, "icons", "icon-app-light.svg"), APP_ICON_LIGHT);
  writeFileSync(join(SRC, "icons", "icon-app-dark.svg"), APP_ICON_DARK);

  const assetsDir = join(REPO_ROOT, "assets");
  writeFileSync(join(assetsDir, "icon-app-light.svg"), APP_ICON_LIGHT);
  writeFileSync(join(assetsDir, "icon-app-dark.svg"), APP_ICON_DARK);

  for (const size of CHROMIUM_PNG_SIZES) {
    rasterizeSvgString(APP_ICON_LIGHT, size, join(SRC, `icons/icon-${size}.png`));
  }

  syncDashLogoHtml(SRC);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildIcons()
    .then(() =>
      console.log(
        `Wrote src/icons and assets/ (light+dark SVG); Chromium icon-{${CHROMIUM_PNG_SIZES.join(",")}}.png`,
      ),
    )
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}