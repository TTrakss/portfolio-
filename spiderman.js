const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const parallaxEls = document.querySelectorAll("[data-speed]");
const sideThread = document.getElementById("sideWebThread");

if ((parallaxEls.length || sideThread) && (!reduceMotion || sideThread)) {
  let ticking = false;

  function update() {
    const y = window.scrollY;

    if (!reduceMotion) {
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.speed) || 0;
        el.style.setProperty("--py", y * speed + "px");
      });
    }

    if (sideThread) {
      const height = Math.min(40 + y * 0.18, 320);
      sideThread.style.height = height + "px";
    }

    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    },
    { passive: true }
  );

  update();
}
