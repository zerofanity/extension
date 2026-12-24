import opentype from "opentype.js";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const NOTO_SANS_BOLD_URL =
  "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSans/NotoSans-Bold.ttf";

const ZOF_GLYPHS = ["Z", "\u00F8", "F"];
const FONT_SIZE = 58;
const LETTER_SPACING = FONT_SIZE * 0.02;

let fontCache;

export async function ensureIconFont() {
  if (fontCache) return fontCache;
  const res = await fetch(NOTO_SANS_BOLD_URL);
  if (!res.ok) {
    throw new Error(`Failed to download Noto Sans Bold (${res.status}): ${NOTO_SANS_BOLD_URL}`);
  }
  const data = Buffer.from(await res.arrayBuffer());
  fontCache = opentype.parse(data);
  return fontCache;
}

function loadFont() {
  if (!fontCache) {
    throw new Error("Call ensureIconFont() before generating icon paths");
  }
  return fontCache;
}

function layoutZofPaths(renderGlyph) {
  const font = loadFont();
  const emScale = FONT_SIZE / font.unitsPerEm;
  const advances = ZOF_GLYPHS.map((ch) => font.charToGlyph(ch).advanceWidth * emScale);
  const totalAdvance =
    advances.reduce((sum, w) => sum + w, 0) + LETTER_SPACING * (ZOF_GLYPHS.length - 1);
  let x = (128 - totalAdvance) / 2;
  const ascender = font.ascender * emScale;
  const descender = Math.abs(font.descender * emScale);
  const y = 64 + (ascender - descender) / 2;

  const parts = [];
  for (let i = 0; i < ZOF_GLYPHS.length; i++) {
    const ch = ZOF_GLYPHS[i];
    const path = font.getPath(ch, x, y, FONT_SIZE);
    parts.push(renderGlyph(ch, path, i));
    x += advances[i] + (i < ZOF_GLYPHS.length - 1 ? LETTER_SPACING : 0);
  }
  return parts.join("\n  ");
}

export function appIconSvg(opts) {
  const fills = [opts.zfColor, opts.oColor, opts.zfColor];
  const paths = layoutZofPaths((ch, path, i) => {
    return `<path fill="${fills[i]}" d="${path.toPathData(2)}"/>`;
  });

  const bg = opts.transparent
    ? ""
    : `<rect width="128" height="128" rx="28" ry="28" fill="${opts.background}"/>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  ${bg}
  ${paths}
</svg>`;
}

export function appIconLightSvg() {
  return appIconSvg({
    background: "#ffffff",
    zfColor: "#1f2328",
    oColor: "#d93025",
  });
}

export function appIconDarkSvg() {
  return appIconSvg({
    background: "#1c1f26",
    zfColor: "#f0f1f3",
    oColor: "#ff5c52",
  });
}

export function dashLogoInnerMarkup() {
  const classes = ["logo-zf", "logo-o", "logo-zf"];
  return layoutZofPaths((ch, path, i) => {
    return `<path class="${classes[i]}" d="${path.toPathData(2)}"/>`;
  });
}

const DASH_LOGO_SVG_RE =
  /<svg class="dash-logo"[\s\S]*?<\/svg>/g;

const DASH_LOGO_WRAPPER =
  (inner) =>
  `<svg class="dash-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="40" height="40" role="img" aria-label="ZerøFanity">
          ${inner}
        </svg>`;

const DASH_LOGO_WRAPPER_HIDDEN =
  (inner) =>
  `<svg class="dash-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="40" height="40" aria-hidden="true">
          ${inner}
        </svg>`;

export function syncDashLogoHtml(rootDir) {
  const inner = dashLogoInnerMarkup();

  const optionsPath = join(rootDir, "options", "options.html");
  let optionsHtml = readFileSync(optionsPath, "utf8");
  const optionsMatches = [...optionsHtml.matchAll(DASH_LOGO_SVG_RE)];
  if (optionsMatches.length !== 2) {
    throw new Error(`Expected 2 dash-logo SVGs in options.html, found ${optionsMatches.length}`);
  }
  let optIdx = 0;
  optionsHtml = optionsHtml.replace(DASH_LOGO_SVG_RE, () => {
    optIdx += 1;
    return optIdx === 1 ? DASH_LOGO_WRAPPER(inner) : DASH_LOGO_WRAPPER_HIDDEN(inner);
  });
  writeFileSync(optionsPath, optionsHtml);

  const donatePath = join(rootDir, "options", "donate.html");
  let donateHtml = readFileSync(donatePath, "utf8");
  donateHtml = donateHtml.replace(DASH_LOGO_SVG_RE, DASH_LOGO_WRAPPER_HIDDEN(inner));
  writeFileSync(donatePath, donateHtml);
}