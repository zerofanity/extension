(function initHeroWordSwap() {
  const words = ["clean", "safe", "calm", "civil"];
  const wordEl = document.getElementById("heroWord");
  if (!wordEl) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let index = 0;
  let exitTimer = null;

  window.setInterval(function () {
    wordEl.classList.remove("hero-word-in");
    wordEl.classList.add("hero-word-out");
    if (exitTimer) window.clearTimeout(exitTimer);
    exitTimer = window.setTimeout(function () {
      index = (index + 1) % words.length;
      wordEl.textContent = words[index];
      wordEl.classList.remove("hero-word-out");
      wordEl.classList.add("hero-word-from");
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          wordEl.classList.remove("hero-word-from");
          wordEl.classList.add("hero-word-in");
        });
      });
    }, 320);
  }, 3000);
})();