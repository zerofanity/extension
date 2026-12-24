/* global zerofanityReadSettings, zerofanityApplyTheme, ZEROFANITY_SUPPORT, zerofanityFillSupportLinkList, zerofanityBindExternalLink */

async function initDonate() {
  const cfg = globalThis.ZEROFANITY_SUPPORT;
  const intro = document.getElementById("donateIntro");
  const list = document.getElementById("supportLinkList");

  intro.textContent = cfg.intro;
  globalThis.zerofanityFillSupportLinkList(list, cfg.links);

  try {
    const settings = await zerofanityReadSettings();
    zerofanityApplyTheme(settings.theme || "system");
  } catch {
    zerofanityApplyTheme("system");
  }
}

initDonate().catch((err) => console.error("[ZerøFanity] donate", err));