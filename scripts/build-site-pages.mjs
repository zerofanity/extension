#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const docs = process.env.SITE_OUT_DIR || path.join(process.cwd(), "docs");
const icon =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'%3E%3Crect width='128' height='128' rx='28' fill='%23ffffff'/%3E%3Cpath fill='%231f2328' d='M44.37 79.25L44.37 86.50L13.57 86.50L13.57 80.82L33.41 52.34L14.09 52.34L14.09 45.09L43.84 45.09L43.84 50.78L24.01 79.25'/%3E%3Cpath fill='%23d93025' d='M80.21 70.61Q80.21 78.50 76.06 82.79Q71.92 87.08 64.78 87.08Q62.98 87.08 61.33 86.74Q59.68 86.39 58.17 85.81L56.26 88.65L51.91 85.69L53.82 82.85Q51.79 80.70 50.66 77.66Q49.53 74.61 49.53 70.61Q49.53 62.72 53.65 58.49Q57.77 54.26 64.96 54.26Q68.73 54.26 71.97 55.71L73.54 53.39L77.83 56.46L76.21 58.84Q78.12 60.93 79.17 63.88Q80.21 66.84 80.21 70.61M58.34 70.61Q58.34 73.40 58.87 75.31L67.86 61.85Q66.58 61.22 64.84 61.22Q61.42 61.22 59.88 63.57Q58.34 65.91 58.34 70.61M71.39 70.61Q71.39 68.35 71.05 66.61L62.29 79.72Q63.33 80.12 64.90 80.12Q68.32 80.12 69.86 77.72Q71.39 75.31 71.39 70.61'/%3E%3Cpath fill='%231f2328' d='M97.84 70.15L97.84 86.50L89.20 86.50L89.20 45.09L112.92 45.09L112.92 52.28L97.84 52.28L97.84 62.96L111.88 62.96L111.88 70.15'/%3E%3C/svg%3E";

const logoMark = `<svg class="brand-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="36" height="36" aria-hidden="true">
            <path class="logo-zf" d="M44.37 79.25L44.37 86.50L13.57 86.50L13.57 80.82L33.41 52.34L14.09 52.34L14.09 45.09L43.84 45.09L43.84 50.78L24.01 79.25"/>
            <path class="logo-o" d="M80.21 70.61Q80.21 78.50 76.06 82.79Q71.92 87.08 64.78 87.08Q62.98 87.08 61.33 86.74Q59.68 86.39 58.17 85.81L56.26 88.65L51.91 85.69L53.82 82.85Q51.79 80.70 50.66 77.66Q49.53 74.61 49.53 70.61Q49.53 62.72 53.65 58.49Q57.77 54.26 64.96 54.26Q68.73 54.26 71.97 55.71L73.54 53.39L77.83 56.46L76.21 58.84Q78.12 60.93 79.17 63.88Q80.21 66.84 80.21 70.61M58.34 70.61Q58.34 73.40 58.87 75.31L67.86 61.85Q66.58 61.22 64.84 61.22Q61.42 61.22 59.88 63.57Q58.34 65.91 58.34 70.61M71.39 70.61Q71.39 68.35 71.05 66.61L62.29 79.72Q63.33 80.12 64.90 80.12Q68.32 80.12 69.86 77.72Q71.39 75.31 71.39 70.61"/>
            <path class="logo-zf" d="M97.84 70.15L97.84 86.50L89.20 86.50L89.20 45.09L112.92 45.09L112.92 52.28L97.84 52.28L97.84 62.96L111.88 62.96L111.88 70.15"/>
          </svg>`;

const navItems = [
  ["index.html", "Home"],
  ["demo.html", "Demo"],
  ["features.html", "Features"],
  ["how.html", "How it works"],
  ["privacy.html", "Privacy"],
  ["install.html", "Install"],
];

function nav(current) {
  return navItems
    .map(([href, label]) => {
      const cur = href === current ? ' aria-current="page"' : "";
      return `<a href="${href}"${cur}>${label}</a>`;
    })
    .join("\n          ");
}

function shell({ file, title, description, mainClass, body, scripts }) {
  const scriptTags = scripts.map((s) => `    <script src="${s}" defer></script>`).join("\n");
  return `<!DOCTYPE html>
<html lang="en" data-theme="system">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="icon" href="${icon}" />
    <link rel="stylesheet" href="site.css" />
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>

    <header class="site-head">
      <div class="wrap head-inner">
        <a class="brand" href="index.html" aria-label="ZerøFanity home">
          ${logoMark}
          <span class="brand-name">ZerøFanity</span>
        </a>
        <nav class="nav" aria-label="Primary">
          ${nav(file)}
        </nav>
        <div class="head-actions">
          <label class="theme-field">
            <span class="sr-only">Theme</span>
            <select id="theme">
              <option value="system">Match system</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <a class="btn-header-pill" href="https://github.com/zerofanity/extension" target="_blank" rel="noopener noreferrer">
            <svg width="16" height="16" viewBox="0 0 98 96" aria-hidden="true">
              <path fill="currentColor" d="M41.4395 69.3848C28.8066 67.8535 19.9062 58.7617 19.9062 46.9902C19.9062 42.2051 21.6289 37.0371 24.5 33.5918C23.2559 30.4336 23.4473 23.7344 24.8828 20.959C28.7109 20.4805 33.8789 22.4902 36.9414 25.2656C40.5781 24.1172 44.4062 23.543 49.0957 23.543C53.7852 23.543 57.6133 24.1172 61.0586 25.1699C64.0254 22.4902 69.2891 20.4805 73.1172 20.959C74.457 23.543 74.6484 30.2422 73.4043 33.4961C76.4668 37.1328 78.0937 42.0137 78.0937 46.9902C78.0937 58.7617 69.1934 67.6621 56.3691 69.2891C59.623 71.3945 61.8242 75.9883 61.8242 81.252L61.8242 91.2051C61.8242 94.0762 64.2168 95.7031 67.0879 94.5547C84.4102 87.9512 98 70.6289 98 49.1914C98 22.1074 75.9883 6.69539e-07 48.9043 4.309e-07C21.8203 1.92261e-07 -1.9479e-07 22.1074 -4.3343e-07 49.1914C-6.20631e-07 70.4375 13.4941 88.0469 31.6777 94.6504C34.2617 95.6074 36.75 93.8848 36.75 91.3008L36.75 83.6445C35.4102 84.2188 33.6875 84.6016 32.1562 84.6016C25.8398 84.6016 22.1074 81.1563 19.4277 74.7441C18.375 72.1602 17.2266 70.6289 15.0254 70.3418C13.877 70.2461 13.4941 69.7676 13.4941 69.1934C13.4941 68.0449 15.4082 67.1836 17.3223 67.1836C20.0977 67.1836 22.4902 68.9063 24.9785 72.4473C26.8926 75.2227 28.9023 76.4668 31.2949 76.4668C33.6875 76.4668 35.2187 75.6055 37.4199 73.4043C39.0469 71.7773 40.291 70.3418 41.4395 69.3848Z" />
            </svg>
            GitHub
          </a>
        </div>
      </div>
    </header>

    <main id="main" class="${mainClass}">
${body}
    </main>

    <footer class="site-foot">
      <div class="wrap foot-inner">
        <div class="foot-brand">
          <svg class="brand-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="28" height="28" aria-hidden="true">
            <path class="logo-zf" d="M44.37 79.25L44.37 86.50L13.57 86.50L13.57 80.82L33.41 52.34L14.09 52.34L14.09 45.09L43.84 45.09L43.84 50.78L24.01 79.25"/>
            <path class="logo-o" d="M80.21 70.61Q80.21 78.50 76.06 82.79Q71.92 87.08 64.78 87.08Q62.98 87.08 61.33 86.74Q59.68 86.39 58.17 85.81L56.26 88.65L51.91 85.69L53.82 82.85Q51.79 80.70 50.66 77.66Q49.53 74.61 49.53 70.61Q49.53 62.72 53.65 58.49Q57.77 54.26 64.96 54.26Q68.73 54.26 71.97 55.71L73.54 53.39L77.83 56.46L76.21 58.84Q78.12 60.93 79.17 63.88Q80.21 66.84 80.21 70.61M58.34 70.61Q58.34 73.40 58.87 75.31L67.86 61.85Q66.58 61.22 64.84 61.22Q61.42 61.22 59.88 63.57Q58.34 65.91 58.34 70.61M71.39 70.61Q71.39 68.35 71.05 66.61L62.29 79.72Q63.33 80.12 64.90 80.12Q68.32 80.12 69.86 77.72Q71.39 75.31 71.39 70.61"/>
            <path class="logo-zf" d="M97.84 70.15L97.84 86.50L89.20 86.50L89.20 45.09L112.92 45.09L112.92 52.28L97.84 52.28L97.84 62.96L111.88 62.96L111.88 70.15"/>
          </svg>
          <span>ZerøFanity</span>
        </div>
        <p>Free and open source · MIT License</p>
        <a href="https://github.com/zerofanity/extension" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </footer>
${scriptTags}
  </body>
</html>
`;
}

const demoMarkup = `
      <div class="wrap demo-layout">
          <header class="demo-copy section-head">
            <p class="section-label">Live demo</p>
            <h1 id="demo-heading">Filter off vs filter on</h1>
            <p class="section-lede">
              Drag the handle to compare a page with profanity masked as <span class="filter-demo-grawlix">@$%#</span> and the same text with offensive terms removed.
            </p>
          </header>
          <aside class="preview pane-card demo-panel" aria-label="Interactive filter demo">
            <div class="preview-head">
              <span>Swipe to compare</span>
            </div>
            <div class="filter-demo">
              <div class="filter-demo-bar" aria-hidden="true">
                <div class="filter-demo-dots"><span></span><span></span><span></span></div>
                <div class="filter-demo-url">https://example.com/community/discussion</div>
              </div>
              <div class="filter-demo-compare" id="filterCompare" role="slider" aria-label="Compare filtering off and on" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" tabindex="0">
                <div class="filter-demo-pane filter-demo-pane-off" aria-hidden="true">
                  <span class="filter-demo-badge filter-demo-badge-off">Filter off</span>
                  <p class="filter-demo-comment">
                    <span class="filter-demo-meta">ModTeam · 1h ago</span>
                    Please keep it civil. Comments like “this is <span class="filter-demo-grawlix">@$%#</span> ridiculous” do not belong here.
                  </p>
                </div>
                <div class="filter-demo-pane filter-demo-pane-on" aria-hidden="true">
                  <span class="filter-demo-badge filter-demo-badge-on">Filter on</span>
                  <p class="filter-demo-comment">
                    <span class="filter-demo-meta">ModTeam · 1h ago</span>
                    Please keep it civil. Comments like “this is ridiculous” do not belong here.
                  </p>
                </div>
                <div class="filter-demo-handle" aria-hidden="true">
                  <div class="filter-demo-knob" id="filterCompareKnob">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M8 7l-4 5 4 5M16 7l4 5-4 5" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
            <p class="preview-note">Filter off · <span class="filter-demo-grawlix">@$%#</span> &nbsp;|&nbsp; Filter on · removed</p>
          </aside>
      </div>`;

const pages = [
  {
    file: "index.html",
    title: "ZerøFanity — Profanity filter",
    description:
      "Free, open-source browser extension that filters profanity and slurs on websites. Everything runs locally in your browser.",
    mainClass: "site-section site-section-hero",
    scripts: ["site.js", "hero.js"],
    body: `      <div class="wrap hero">
        <h1 id="hero-heading">
          <span class="hero-title-line" aria-live="polite" aria-atomic="true">
            Keep your browsing experience as
            <span class="hero-word-slot">
              <span class="hero-word hero-word-in" id="heroWord">clean</span>
            </span>
          </span>
          <span class="hero-title-line">as possible.</span>
        </h1>
        <p class="lede">
          ZerøFanity (ZøF) is a simple, lightweight, free and open-source profanity filter browser extension that removes swear words, slurs, and other offensive terms from text on websites.
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="install.html">Install the add-on</a>
          <a class="btn" href="demo.html">See the demo</a>
          <a class="btn" href="https://github.com/zerofanity/extension" target="_blank" rel="noopener noreferrer">View source</a>
        </div>
      </div>`,
  },
  {
    file: "demo.html",
    title: "Demo — ZerøFanity",
    description: "Interactive demo comparing ZerøFanity with filtering off vs on.",
    mainClass: "page-main page-main--alt",
    scripts: ["site.js", "filter-demo.js"],
    body: demoMarkup,
  },
  {
    file: "features.html",
    title: "Features — ZerøFanity",
    description: "Per-site controls, severity levels, encrypted word list, themes, and more.",
    mainClass: "page-main",
    scripts: ["site.js"],
    body: `      <div class="wrap">
        <header class="section-head section-head--wide">
          <p class="section-label">Features</p>
          <h1 id="features-heading">One panel for the settings you need</h1>
          <p class="section-lede">Per-site toggle, stats, filter mode, severity, exclusions, and theme—on one page.</p>
        </header>
        <div class="feature-grid">
          <article class="pane-card"><h2>Real-time filtering</h2><p>Filters text as the page loads and as new content appears.</p></article>
          <article class="pane-card"><h2>Remove or bleep</h2><p>Remove matches by default, or mask them with asterisks.</p></article>
          <article class="pane-card"><h2>Severity levels</h2><p>Turn mild, moderate, and severe lists on or off independently.</p></article>
          <article class="pane-card"><h2>Per-site control</h2><p>Pause filtering for the current hostname, or keep a list of excluded sites.</p></article>
          <article class="pane-card"><h2>Encrypted word list</h2><p>The built-in list ships encrypted—not as plaintext in the repo.</p></article>
          <article class="pane-card"><h2>Light and dark</h2><p>Match system appearance, or choose light or dark.</p></article>
        </div>
      </div>`,
  },
  {
    file: "how.html",
    title: "How it works — ZerøFanity",
    description: "Install, browse, and adjust ZerøFanity—all filtering stays on your device.",
    mainClass: "page-main page-main--alt",
    scripts: ["site.js"],
    body: `      <div class="wrap">
        <header class="section-head">
          <p class="section-label">How it works</p>
          <h1 id="how-heading">Local filtering you can pause anytime</h1>
        </header>
        <ol class="steps">
          <li class="pane-card"><span class="step-num">1</span><h2>Install</h2><p>Install in Firefox or Chromium, then allow access to sites.</p></li>
          <li class="pane-card"><span class="step-num">2</span><h2>Browse</h2><p>Whole-word matching with basic leetspeak handling. Skips code blocks, preformatted text, and editable fields.</p></li>
          <li class="pane-card"><span class="step-num">3</span><h2>Adjust</h2><p>Use the toolbar panel to change mode, severity, theme, or pause one site.</p></li>
        </ol>
      </div>`,
  },
  {
    file: "privacy.html",
    title: "Privacy — ZerøFanity",
    description: "ZerøFanity runs locally in your browser. No accounts, no telemetry.",
    mainClass: "page-main",
    scripts: ["site.js"],
    body: `      <div class="wrap split">
        <header class="section-head">
          <p class="section-label">Privacy</p>
          <h1 id="privacy-heading">Nothing leaves the browser</h1>
          <p class="section-lede">All filtering happens on your device. No page data or settings are sent to a server.</p>
        </header>
        <ul class="privacy-list pane-card">
          <li><strong>No accounts</strong><span>Install it and use it. There is no sign-in.</span></li>
          <li><strong>No telemetry</strong><span>Firefox data collection is set to none.</span></li>
          <li><strong>Local settings</strong><span>Preferences stay in browser storage (and sync if your browser does).</span></li>
        </ul>
      </div>`,
  },
  {
    file: "install.html",
    title: "Install — ZerøFanity",
    description: "Download ZerøFanity for Firefox, Chromium, or Firefox Nightly on Android.",
    mainClass: "page-main page-main--alt",
    scripts: ["site.js"],
    body: `      <div class="wrap">
        <header class="section-head section-head--wide">
          <p class="section-label">Install</p>
          <h1 id="install-heading">Get it from GitHub</h1>
          <p class="section-lede">
            Download a release or load the extension from source at
            <a href="https://github.com/zerofanity/extension" target="_blank" rel="noopener noreferrer">github.com/zerofanity/extension</a>.
          </p>
        </header>
        <div class="install-grid">
          <article class="pane-card">
            <h2>Firefox</h2>
            <ol>
              <li>Open <code>about:debugging</code> → This Firefox</li>
              <li>Choose <strong>Load Temporary Add-on…</strong></li>
              <li>Select the <code>.xpi</code> from Releases, or <code>src/manifest.json</code> for a temporary load</li>
            </ol>
          </article>
          <article class="pane-card">
            <h2>Chrome, Edge, Brave</h2>
            <ol>
              <li>Open the extensions page and enable Developer mode</li>
              <li>Choose <strong>Load unpacked</strong></li>
              <li>Select the <code>src/</code> folder</li>
            </ol>
          </article>
          <article class="pane-card">
            <h2>Firefox Nightly on Android</h2>
            <ol>
              <li>Download the sideload XPI from the repository</li>
              <li>Allow unsigned add-ons in Nightly</li>
              <li>Install from file, then allow access to websites</li>
            </ol>
          </article>
        </div>
      </div>`,
  },
];

for (const page of pages) {
  const html = shell(page);
  fs.writeFileSync(path.join(docs, page.file), html);
}

console.log(`Wrote ${pages.length} pages to ${docs}/`);