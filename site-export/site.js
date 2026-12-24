(function initSiteTheme() {
  const themeSelect = document.getElementById("theme");
  const storedTheme = localStorage.getItem("zerofanity-site-theme") || "system";

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    if (themeSelect) themeSelect.value = theme;
  }

  applyTheme(storedTheme);

  if (themeSelect) {
    themeSelect.addEventListener("change", function () {
      const theme = themeSelect.value;
      localStorage.setItem("zerofanity-site-theme", theme);
      applyTheme(theme);
    });
  }
})();