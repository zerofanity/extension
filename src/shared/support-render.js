const zerofanityExtApi = typeof browser !== "undefined" ? browser : chrome;

function zerofanityDismissSupportOverlay() {
  for (const id of ["supportOverlay", "aboutOverlay"]) {
    const overlay = document.getElementById(id);
    if (overlay) overlay.hidden = true;
  }
  document.body.classList.remove("support-open", "about-open");
  document.getElementById("supportBtn")?.setAttribute("aria-expanded", "false");
  document.getElementById("aboutBtn")?.setAttribute("aria-expanded", "false");
}

function zerofanityCloseExtensionPanel() {
  zerofanityDismissSupportOverlay();
  const action = zerofanityExtApi?.action || zerofanityExtApi?.browserAction;
  if (action?.closePopup) {
    action.closePopup().catch(() => {});
  }
  try {
    window.close();
  } catch {
    /* popup may refuse close outside a user gesture */
  }
}

function zerofanityOpenExternalUrl(url) {
  const href = String(url || "").trim();
  if (!href || !/^https?:/i.test(href)) return;

  const afterOpen = () => {
    zerofanityCloseExtensionPanel();
  };

  if (zerofanityExtApi?.tabs?.create) {
    zerofanityExtApi.tabs
      .create({ url: href, active: true })
      .then(afterOpen)
      .catch(() => {
        window.open(href, "_blank", "noopener,noreferrer");
        afterOpen();
      });
    return;
  }
  window.open(href, "_blank", "noopener,noreferrer");
  afterOpen();
}

function zerofanityBindExternalLink(anchor, url) {
  if (!anchor) return;
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.addEventListener("click", (e) => {
    e.preventDefault();
    zerofanityOpenExternalUrl(url);
  });
}

function zerofanityEscapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function zerofanityFillSupportLinkList(listEl, links) {
  listEl.replaceChildren();
  for (const item of links) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = item.url;
    a.innerHTML = `<span class="link-label">${zerofanityEscapeHtml(item.label)}</span><span class="link-hint">${zerofanityEscapeHtml(item.hint)}</span>`;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      zerofanityOpenExternalUrl(item.url);
    });
    li.appendChild(a);
    listEl.appendChild(li);
  }
}

if (typeof globalThis !== "undefined") {
  globalThis.zerofanityBindExternalLink = zerofanityBindExternalLink;
  globalThis.zerofanityFillSupportLinkList = zerofanityFillSupportLinkList;
}