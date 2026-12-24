(function initFilterCompare() {
  const root = document.getElementById("filterCompare");
  if (!root) return;

  const onPane = root.querySelector(".filter-demo-pane-on");
  let split = 50;
  let dragging = false;
  let activePointer = null;

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function setSplit(percent) {
    split = clamp(percent, 4, 96);
    root.style.setProperty("--split", split + "%");
    if (onPane) {
      onPane.style.clipPath = "inset(0 " + (100 - split) + "% 0 0)";
    }
    root.setAttribute("aria-valuenow", String(Math.round(split)));
  }

  function splitFromPointer(clientX) {
    const rect = root.getBoundingClientRect();
    if (!rect.width) return;
    setSplit(((clientX - rect.left) / rect.width) * 100);
  }

  function endDrag(event) {
    if (!dragging) return;
    if (event && event.pointerId != null && activePointer != null && event.pointerId !== activePointer) {
      return;
    }
    dragging = false;
    activePointer = null;
  }

  function onWindowPointerMove(event) {
    if (!dragging) return;
    if (activePointer != null && event.pointerId !== activePointer) return;
    event.preventDefault();
    splitFromPointer(event.clientX);
  }

  function beginDrag(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    dragging = true;
    activePointer = event.pointerId;
    splitFromPointer(event.clientX);
  }

  root.addEventListener("pointerdown", beginDrag);
  window.addEventListener("pointermove", onWindowPointerMove, { passive: false });
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  window.addEventListener("blur", endDrag);

  root.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setSplit(split - 4);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setSplit(split + 4);
    } else if (event.key === "Home") {
      event.preventDefault();
      setSplit(4);
    } else if (event.key === "End") {
      event.preventDefault();
      setSplit(96);
    }
  });

  setSplit(50);
})();