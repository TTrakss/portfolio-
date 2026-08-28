const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const parallaxEls = document.querySelectorAll("[data-speed]");

if (parallaxEls.length && !reduceMotion) {
  let ticking = false;

  function updateParallax() {
    const y = window.scrollY;
    parallaxEls.forEach((el) => {
      const speed = parseFloat(el.dataset.speed) || 0;
      el.style.setProperty("--py", y * speed + "px");
    });
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    },
    { passive: true }
  );

  updateParallax();
}
