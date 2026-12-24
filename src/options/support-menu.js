/* global ZEROFANITY_SUPPORT, zerofanityFillSupportLinkList, zerofanityBindExternalLink */

function initSupportOverlay() {
  const cfg = globalThis.ZEROFANITY_SUPPORT;
  const btn = document.getElementById("supportBtn");
  const overlay = document.getElementById("supportOverlay");
  const closeBtn = document.getElementById("supportClose");
  const intro = document.getElementById("supportIntro");
  const list = document.getElementById("supportLinkList");
  const website = document.getElementById("supportWebsite");
  if (!btn || !overlay || !closeBtn || !cfg || !list) return;

  intro.textContent = cfg.intro;
  globalThis.zerofanityFillSupportLinkList(list, cfg.links);
  website.textContent = cfg.website.label;
  globalThis.zerofanityBindExternalLink(website, cfg.website.url);

  function setOpen(open) {
    overlay.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("support-open", open);
    if (open) {
      const aboutOverlay = document.getElementById("aboutOverlay");
      if (aboutOverlay) aboutOverlay.hidden = true;
      document.body.classList.remove("about-open");
      const aboutBtn = document.getElementById("aboutBtn");
      aboutBtn?.setAttribute("aria-expanded", "false");
      closeBtn.focus();
    }
  }

  btn.addEventListener("click", () => setOpen(true));
  closeBtn.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !overlay.hidden) setOpen(false);
  });

  globalThis.zerofanitySetSupportOverlayOpen = setOpen;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSupportOverlay);
} else {
  initSupportOverlay();
}