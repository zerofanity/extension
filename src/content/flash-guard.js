(function () {
  try {
    document.documentElement?.removeAttribute("data-zerofanity-ready");
  } catch {
    /* ignore */
  }
  window.addEventListener(
    "pageshow",
    () => {
      try {
        document.documentElement?.removeAttribute("data-zerofanity-ready");
      } catch {
        /* ignore */
      }
    },
    true
  );
})();