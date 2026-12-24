/* global ZEROFANITY_ABOUT, zerofanityBindExternalLink, zerofanityUiApi */

function zerofanityAboutIconVariant() {
  const theme = document.documentElement.getAttribute("data-theme") || "system";
  let uiDark;
  if (theme === "dark") uiDark = true;
  else if (theme === "light") uiDark = false;
  else uiDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return uiDark ? "light" : "dark";
}

function zerofanityAboutIconAssets(variant) {
  const file = variant === "light" ? "icon-app-light.svg" : "icon-app-dark.svg";
  return { src: `../icons/${file}` };
}

function zerofanityUpdateAboutAppIcon() {
  const img = document.getElementById("aboutAppIcon");
  if (!img) return;
  const assets = zerofanityAboutIconAssets(zerofanityAboutIconVariant());
  if (img.getAttribute("src") !== assets.src) img.setAttribute("src", assets.src);
  img.removeAttribute("srcset");
}

function initAboutOverlay() {
  const cfg = globalThis.ZEROFANITY_ABOUT;
  const btn = document.getElementById("aboutBtn");
  const overlay = document.getElementById("aboutOverlay");
  const closeBtn = document.getElementById("aboutClose");
  const intro = document.getElementById("aboutIntro");
  const versionEl = document.getElementById("aboutVersion");
  if (!btn || !overlay || !closeBtn || !cfg || !intro) return;

  const tagline = document.getElementById("aboutTagline");
  if (tagline) tagline.textContent = cfg.tagline || "";
  intro.textContent = cfg.intro;

  const website = document.getElementById("aboutWebsite");
  const github = document.getElementById("aboutGithub");
  document.getElementById("aboutWebsiteLabel").textContent = cfg.website.label;
  document.getElementById("aboutGithubLabel").textContent = cfg.github.label;
  globalThis.zerofanityBindExternalLink(website, cfg.website.url);
  globalThis.zerofanityBindExternalLink(github, cfg.github.url);

  /* TODO: uncomment when user guide and donations are ready
  const help = document.getElementById("aboutHelp");
  document.getElementById("aboutHelpLabel").textContent = cfg.help.label;
  globalThis.zerofanityBindExternalLink(help, cfg.help.url);

  document.getElementById("aboutSupportLabel").textContent = cfg.support.label;
  document.getElementById("aboutSupportOpen")?.addEventListener("click", () => {
    setOpen(false);
    globalThis.zerofanitySetSupportOverlayOpen?.(true);
  });
  */

  const api = globalThis.zerofanityUiApi;
  if (api?.runtime?.getManifest && versionEl) {
    const { version } = api.runtime.getManifest();
    versionEl.textContent = version.startsWith("v") ? version.slice(1) : version;
  }

  zerofanityUpdateAboutAppIcon();
  const themeObserver = new MutationObserver(zerofanityUpdateAboutAppIcon);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", zerofanityUpdateAboutAppIcon);

  function setOpen(open) {
    overlay.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("about-open", open);
    if (open) {
      zerofanityUpdateAboutAppIcon();
      document.getElementById("supportOverlay").hidden = true;
      document.body.classList.remove("support-open");
      const supportBtn = document.getElementById("supportBtn");
      supportBtn?.setAttribute("aria-expanded", "false");
      closeBtn.focus();
    }
  }

  btn.addEventListener("click", () => setOpen(true));
  closeBtn.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !overlay.hidden) setOpen(false);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAboutOverlay);
} else {
  initAboutOverlay();
}

if (typeof globalThis !== "undefined") {
  globalThis.zerofanityUpdateAboutAppIcon = zerofanityUpdateAboutAppIcon;
}