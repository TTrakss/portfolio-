document.getElementById("year").textContent = new Date().getFullYear();

// Line icons from Feather (feathericons.com, MIT license)
function icon(paths) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + paths + "</svg>";
}

const ICONS = {
  volume: icon('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'),
  mute: icon('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>'),
  moon: icon('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  sun: icon('<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'),
  zoom: icon('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>'),
  external: icon('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>'),
  download: icon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
  arrowRight: icon('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>'),
};

// Soft UI sounds. Browsers only allow audio after the first click/keypress,
// so the context is created lazily on the first user gesture.
const uiSound = (() => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let enabled = true;
  try {
    enabled = localStorage.getItem("sound") !== "off";
  } catch (e) {}

  function unlock() {
    if (!AudioCtx) return;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();
  }
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);

  function ready() {
    return enabled && ctx && ctx.state === "running";
  }

  // A short burst of white noise, reused for every "paper" sound
  let noiseBuffer = null;
  function getNoise() {
    if (!noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 0.08);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function noiseTick(freq, q, volume, length) {
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = getNoise();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + length + 0.01);
  }

  function tone(from, to, volume, length) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  return {
    isEnabled: () => enabled,
    setEnabled(value) {
      enabled = value;
      try {
        localStorage.setItem("sound", value ? "on" : "off");
      } catch (e) {}
    },
    // Hover: a soft pencil tap on paper
    hover() {
      if (!ready()) return;
      noiseTick(2600 + Math.random() * 600, 1.4, 0.05, 0.025);
    },
    // Click: a rounder "tok" with a tiny paper snap on top
    click() {
      if (!ready()) return;
      tone(340, 170, 0.12, 0.09);
      noiseTick(1800, 0.9, 0.06, 0.03);
    },
  };
})();

// Hover sounds only play inside the project drawer
const HOVER_SOUND_TARGETS = ".drawer button";
let lastHovered = null;

document.addEventListener("pointerover", (e) => {
  if (e.pointerType === "touch") return;
  const target = e.target.closest(HOVER_SOUND_TARGETS);
  if (target && target !== lastHovered) uiSound.hover();
  lastHovered = target;
});

document.addEventListener("click", (e) => {
  if (e.target.closest("button, a")) uiSound.click();
});

const soundToggle = document.getElementById("soundToggle");

function renderSoundToggle() {
  const on = uiSound.isEnabled();
  soundToggle.innerHTML = on ? ICONS.volume : ICONS.mute;
  soundToggle.setAttribute("aria-pressed", String(on));
  soundToggle.title = on ? "Slå lyd fra" : "Slå lyd til";
  soundToggle.setAttribute("aria-label", soundToggle.title);
}

if (soundToggle) {
  renderSoundToggle();
  soundToggle.addEventListener("click", () => {
    uiSound.setEnabled(!uiSound.isEnabled());
    renderSoundToggle();
  });
}

// Light/dark mode. The starting theme is set by a small script in <head>
// so the page never flashes the wrong colors.
const themeToggle = document.getElementById("themeToggle");

function currentTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function renderThemeToggle() {
  const dark = currentTheme() === "dark";
  themeToggle.innerHTML = dark ? ICONS.sun : ICONS.moon;
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.title = dark ? "Skift til lyst tema" : "Skift til mørkt tema";
  themeToggle.setAttribute("aria-label", themeToggle.title);
}

if (themeToggle) {
  renderThemeToggle();
  themeToggle.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.add("theme-fade");
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch (e) {}
    renderThemeToggle();
    setTimeout(() => root.classList.remove("theme-fade"), 400);
  });
}

// Background: faint code and shapes floating upwards, with a little mouse and scroll parallax.
// Things steer around each other so they never overlap.
const bgCanvas = document.getElementById("bgCode");

if (bgCanvas && bgCanvas.getContext) {
  const ctx = bgCanvas.getContext("2d");
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FONT = '"JetBrains Mono", "Cascadia Code", Consolas, monospace';
  const GAP = 16; // free space kept around everything

  const TOKENS = ["{ }", "</>", "=>", "( )", ";", "[ ]", "&&", "//", "++", "!=", "===", "#", "%", "fn()", "true", "null", "<p>", "</div>", "const", "let", "if", "for", "return", "git", "npm", "async", "{...}", "$"];
  const SNIPPETS = ["if (x > 0) {", "return true;", "let i = 0;", 'console.log("hej")', "while (true) {}", "import data", '<div class="app">', "npm run dev", "git push", "x = x + 1;", "for (const p of list)", "function start() {", "SELECT * FROM", 'print("Hello")', "await fetch(url)"];
  const HEX = ["#b39dfa", "#ff7eb6", "#7ee787", "#79c0ff", "#ffa657", "0xFF", "0x1F", "0b1010"];
  const SHAPES = ["square", "circle", "triangle", "plus", "hexagon"];

  // Weighted mix of the different kinds of things
  const KINDS = [
    ["token", 34],
    ["snippet", 14],
    ["binary", 10],
    ["hex", 8],
    ["shape", 20],
    ["window", 9],
    ["cursor", 5],
  ];
  const KIND_TOTAL = KINDS.reduce((sum, k) => sum + k[1], 0);

  let width = 0;
  let height = 0;
  let particles = [];
  let colors = [];
  let mouseX = 0;
  let mouseY = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let running = false;
  let lastTime = 0;
  let lastScroll = window.scrollY;

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickKind() {
    let roll = Math.random() * KIND_TOTAL;
    for (const [kind, weight] of KINDS) {
      roll -= weight;
      if (roll < 0) return kind;
    }
    return "token";
  }

  function readColors() {
    const style = getComputedStyle(document.documentElement);
    colors = ["--accent", "--pink", "--blue", "--green", "--orange"].map((name) => style.getPropertyValue(name).trim());
  }

  function createParticle() {
    const depth = 0.3 + Math.random() * 0.7; // closer things are bigger, faster and stronger
    const p = {
      kind: pickKind(),
      x: 0,
      y: 0,
      depth,
      speed: 6 + depth * 16, // pixels per second
      sway: Math.random() * Math.PI * 2,
      alpha: 0.06 + depth * 0.12,
      color: Math.floor(Math.random() * colors.length),
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.6,
    };

    if (p.kind === "shape" || p.kind === "window") {
      p.shape = pick(SHAPES);
      p.size = p.kind === "window" ? 30 + depth * 26 : 9 + depth * 12;
      p.w = p.kind === "window" ? p.size : p.size * 1.45;
      p.h = p.kind === "window" ? p.size * 0.72 : p.size * 1.45;
      if (p.kind === "window") p.rotSpeed = 0;
      return p;
    }

    if (p.kind === "snippet") {
      p.text = pick(SNIPPETS);
      p.size = 9 + depth * 4;
      p.alpha *= 0.8;
    } else if (p.kind === "binary") {
      p.text = Array.from({ length: 4 + Math.floor(Math.random() * 5) }, () => (Math.random() < 0.5 ? "0" : "1")).join("");
      p.size = 9 + depth * 6;
    } else if (p.kind === "hex") {
      p.text = pick(HEX);
      p.size = 9 + depth * 6;
    } else if (p.kind === "cursor") {
      p.text = "_";
      p.size = 14 + depth * 10;
      p.blink = Math.random() * 2;
    } else {
      p.text = pick(TOKENS);
      p.size = 10 + depth * 10;
    }
    ctx.font = "600 " + p.size.toFixed(1) + "px " + FONT;
    p.w = ctx.measureText(p.text).width;
    p.h = p.size;
    return p;
  }

  function overlapsAny(p, list) {
    return list.some(
      (o) => o !== p && Math.abs(o.x - p.x) < (o.w + p.w) / 2 + GAP && Math.abs(o.y - p.y) < (o.h + p.h) / 2 + GAP
    );
  }

  // Try a few spots and keep the first free one
  function place(p, yMin, yMax) {
    for (let tries = 0; tries < 25; tries++) {
      p.x = p.w / 2 + Math.random() * Math.max(1, width - p.w);
      p.y = yMin + Math.random() * (yMax - yMin);
      if (!overlapsAny(p, particles)) return true;
    }
    return false;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    bgCanvas.width = width * dpr;
    bgCanvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(50, Math.max(16, (width * height) / 24000)));
    particles = [];
    for (let i = 0; i < count; i++) {
      const p = createParticle();
      if (place(p, 0, height)) particles.push(p);
    }
  }

  // New things come in from below, or from above when scrolling back up
  function respawn(i, fromTop) {
    const p = createParticle();
    if (fromTop) {
      if (!place(p, -160, -40)) p.y = -200 - Math.random() * 150;
    } else if (!place(p, height + 40, height + 160)) {
      p.y = height + 200 + Math.random() * 150;
    }
    particles[i] = p;
  }

  function drawShape(p, x, y) {
    const s = p.size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    ctx.strokeStyle = colors[p.color];
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (p.shape === "square") {
      ctx.rect(-s / 2, -s / 2, s, s);
    } else if (p.shape === "circle") {
      ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
    } else if (p.shape === "triangle") {
      ctx.moveTo(0, -s / 2);
      ctx.lineTo(s / 2, s / 2.4);
      ctx.lineTo(-s / 2, s / 2.4);
      ctx.closePath();
    } else if (p.shape === "plus") {
      ctx.moveTo(-s / 2, 0);
      ctx.lineTo(s / 2, 0);
      ctx.moveTo(0, -s / 2);
      ctx.lineTo(0, s / 2);
    } else {
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k;
        ctx[k ? "lineTo" : "moveTo"]((Math.cos(a) * s) / 2, (Math.sin(a) * s) / 2);
      }
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawWindow(p, x, y) {
    const w = p.w;
    const h = p.h;
    const left = x - w / 2;
    const top = y - h / 2;
    ctx.strokeStyle = colors[p.color];
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(left, top, w, h, 4);
    else ctx.rect(left, top, w, h);
    ctx.moveTo(left, top + h * 0.26);
    ctx.lineTo(left + w, top + h * 0.26);
    ctx.stroke();
    const dot = Math.max(1.4, h * 0.05);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, k) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(left + dot * 3 + k * dot * 3, top + h * 0.13, dot, 0, Math.PI * 2);
      ctx.fill();
    });
    // A few "lines of code" inside the window
    ctx.fillStyle = colors[p.color];
    [0.45, 0.62, 0.79].forEach((row, k) => {
      ctx.fillRect(left + w * 0.12 + (k === 1 ? w * 0.08 : 0), top + h * row, w * (k === 2 ? 0.35 : 0.55), Math.max(1.5, h * 0.05));
    });
  }

  function draw(time) {
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;

    // Ease towards the mouse so the parallax feels smooth
    parallaxX += (mouseX - parallaxX) * 0.04;
    parallaxY += (mouseY - parallaxY) * 0.04;
    const scroll = window.scrollY;
    const scrolled = scroll - lastScroll;
    lastScroll = scroll;

    // Move everything (closer things also move more when scrolling) and work out where it lands on screen
    particles.forEach((p, i) => {
      p.y -= p.speed * dt + scrolled * 0.12 * p.depth;
      p.sway += dt * 0.6;
      p.rot += p.rotSpeed * dt;
      if (p.y < -260) respawn(i, false);
      else if (p.y > height + 380) respawn(i, true);
    });
    const screen = particles.map((p) => ({
      x: p.x + Math.sin(p.sway) * 10 * p.depth - parallaxX * 18 * p.depth,
      y: p.y - parallaxY * 18 * p.depth,
    }));

    // Gently push apart anything that is about to overlap
    const push = Math.min(1, dt * 5);
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = screen[j].x - screen[i].x;
        const dy = screen[j].y - screen[i].y;
        const needX = (a.w + b.w) / 2 + GAP - Math.abs(dx);
        const needY = (a.h + b.h) / 2 + GAP - Math.abs(dy);
        if (needX > 0 && needY > 0) {
          const dir = dx === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(dx);
          const shift = needX * push * 0.5;
          a.x -= dir * shift;
          b.x += dir * shift;
          screen[i].x -= dir * shift;
          screen[j].x += dir * shift;
        }
      }
    }
    particles.forEach((p) => {
      p.x = Math.min(Math.max(p.x, -p.w / 2), width + p.w / 2);
    });

    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    particles.forEach((p, i) => {
      const { x, y } = screen[i];
      if (y < -60 || y > height + 60) return;
      ctx.globalAlpha = p.alpha;
      if (p.kind === "shape") {
        drawShape(p, x, y);
      } else if (p.kind === "window") {
        drawWindow(p, x, y);
      } else {
        if (p.kind === "cursor" && (time / 1000 + p.blink) % 1.2 > 0.6) return;
        ctx.fillStyle = colors[p.color];
        ctx.font = "600 " + p.size.toFixed(1) + "px " + FONT;
        ctx.fillText(p.text, x, y);
      }
    });
    ctx.globalAlpha = 1;

    if (running) requestAnimationFrame(draw);
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    lastTime = 0;
    requestAnimationFrame(draw);
  }

  readColors();
  resize();
  if (reduceMotion) draw(0);
  else start();

  window.addEventListener("resize", () => {
    resize();
    if (reduceMotion) draw(0);
  });

  window.addEventListener("pointermove", (e) => {
    mouseX = e.clientX / window.innerWidth - 0.5;
    mouseY = e.clientY / window.innerHeight - 0.5;
  });

  // Pause while the tab is hidden
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false;
    else start();
  });

  // Pick up the new colors when switching light/dark
  new MutationObserver(() => {
    readColors();
    if (reduceMotion) draw(0);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

// Every window with the three dots can be dragged around by its title bar.
// Double click a bar to snap the window back to its place.
const DRAGGABLE = ".window, .file-card";
const dragOffsets = new WeakMap();
let activeDrag = null;
let topZ = 20;

function moveWindow(win, x, y) {
  dragOffsets.set(win, { x, y });
  win.style.translate = x || y ? x + "px " + y + "px" : "";
}

document.addEventListener("pointerdown", (e) => {
  const bar = e.target.closest(".window__bar");
  const win = bar && bar.closest(DRAGGABLE);
  if (!win || e.button !== 0) return;
  const offset = dragOffsets.get(win) || { x: 0, y: 0 };
  activeDrag = {
    win,
    offset,
    downX: e.clientX,
    downY: e.clientY,
    grabX: e.clientX - offset.x,
    grabY: e.clientY - offset.y,
    moved: false,
  };
  bar.setPointerCapture(e.pointerId);
  win.classList.remove("is-returning");
  win.style.zIndex = ++topZ;
});

document.addEventListener("pointermove", (e) => {
  if (!activeDrag) return;
  const { win, offset } = activeDrag;
  // Small wobbles still count as a normal click
  if (!activeDrag.moved && Math.hypot(e.clientX - activeDrag.downX, e.clientY - activeDrag.downY) < 4) return;
  activeDrag.moved = true;
  win.classList.add("is-dragging");

  // Keep at least part of the window on screen
  const rect = win.getBoundingClientRect();
  const current = dragOffsets.get(win) || offset;
  const baseLeft = rect.left - current.x;
  const baseTop = rect.top - current.y;
  const margin = 60;
  const x = Math.min(Math.max(e.clientX - activeDrag.grabX, margin - rect.width - baseLeft), window.innerWidth - margin - baseLeft);
  const y = Math.min(Math.max(e.clientY - activeDrag.grabY, -baseTop), window.innerHeight - margin - baseTop);
  moveWindow(win, x, y);
});

function endDrag() {
  if (!activeDrag) return;
  const { win, moved } = activeDrag;
  win.classList.remove("is-dragging");
  if (moved) {
    // Stop the click that follows a drag from opening a project card
    win.dataset.justDragged = "true";
    setTimeout(() => delete win.dataset.justDragged, 0);
  }
  activeDrag = null;
}

document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);

document.addEventListener(
  "click",
  (e) => {
    const win = e.target.closest(DRAGGABLE);
    if (win && win.dataset.justDragged) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true
);

document.addEventListener("dblclick", (e) => {
  const bar = e.target.closest(".window__bar");
  const win = bar && bar.closest(DRAGGABLE);
  if (!win) return;
  win.classList.add("is-returning");
  moveWindow(win, 0, 0);
  setTimeout(() => win.classList.remove("is-returning"), 500);
});

const revealEls = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window && revealEls.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

const SUBJECT_ICON = `
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>
`;

const PLACEHOLDER_ICON = `
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="3" y="4" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/>
    <path d="M3 15l4.5-4.5a2 2 0 0 1 2.8 0L15 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16.5" cy="9" r="1.5" stroke="currentColor" stroke-width="1.5"/>
  </svg>
`;

const PROJECTS = {
  gf1: [
    {
      id: "intro",
      title: "Intro",
      items: [
        {
          title: "Pitch en farve: Royal blå",
          thumb: "images/thumbs/video-royal-blaa.webp",
          video: "videos/royal-blaa.mp4",
          description: "Vi skulle vælge en tilfældig farve og pitche den.",
        },
        {
          title: "Plakat fra introugen",
          image: "images/projects/intro-plakat.webp",
          description:
            "Vi skulle lave en plakat med tre ting: familie, noget der siger noget om én selv, og noget om ens by. Der skulle også være noget lyserødt med. Rammen er mine to yndlingshold i CS2.",
        },
      ],
    },
    {
      id: "danmark-foer-nu",
      title: "Danmark før og nu + praktikplads",
      items: [
        {
          title: "Artikel om filmen Kongelig affære",
          image: "images/projects/kongelig-affaere.webp",
          description:
            "Vi skulle skrive en nyhedsartikel om filmen Kongelig affære, som om den stod i avisen i 1772. Min artikel handler om, at dronningen har været utro med Struensee, og at kongen nu straffer dem begge.",
        },
        {
          title: "Farvekodet analyse af artiklens opbygning",
          image: "images/projects/kongelig-affaere-annoteret.webp",
          description: "Bagefter farvekodede jeg min artikel, så man kan se, hvor de forskellige dele er, fx rubrik, manchet og brødtekst.",
          legend: [
            { term: "Rubrik", definition: "Den store, fede hovedoverskrift øverst på artiklen." },
            { term: "Byline", definition: "Infolinjen med dato, kategori og afsender." },
            { term: "Overskrift", definition: "Overskriften til et afsnit/underhistorie." },
            { term: "Underrubrik", definition: "Den kursiverede tekst, der uddyber overskriften." },
            { term: "Manchet", definition: "Det indledende afsnit, der opsummerer historien." },
            { term: "Billede", definition: "Fotos, der illustrerer artiklen." },
            { term: "Billedetekst", definition: "Kort tekst, der forklarer hvad billedet viser." },
            { term: "Mellemrubrik", definition: "Mindre overskrift midt i brødteksten, der deler den op." },
            { term: "Brødtekst", definition: "Selve den løbende tekst i artiklen." },
          ],
        },
      ],
    },
    {
      id: "kolding",
      title: "Projekt Kolding",
      items: [
        {
          title: "Portrætartikel: Jesper Buch",
          thumb: "images/thumbs/portraet-jesper-buch.webp",
          pdf: "documents/portraet-jesper-buch.pdf",
          downloadName: "Portrætartikel Jesper Buch.pdf",
          description:
            "Vi skulle skrive en portrætartikel om en kendt person. Jeg valgte Jesper Buch, som startede Just Eat og er med i Løvens Hule. Artiklen fortæller om hans liv, og der er også en faktaboks og lidt om hans datter Fie.",
        },
        {
          title: "Mit projekt om Kolding: et Spiderman svingespil",
          image: "images/projects/kolding-spiderman.webp",
          cta: { label: "Få spillet", href: "spiderman.html" },
        },
        {
          title: "Skitse",
          image: "images/projects/kolding-skitse.png",
          description:
            "Jeg valgte lilla, fordi det er min mors yndlingsfarve. På skitsen ses også Spiderman, der skyder web, ligesom i spillet.",
        },
        {
          title: "Officiel invitation",
          image: "images/projects/kolding-invitation.png",
          description:
            "Invitationen er til mine forældre, så de kan komme til åbent hus på fredag. Bilen, Clash Royale og Spiderman, der spiller skak, er noget, min far godt kan lide. Den lilla baggrund og hendes kat i Spiderman kostume er noget, min mor kan lide.",
        },
      ],
    },
    {
      id: "laereplads-vfu",
      title: "Læreplads søgning +VFU",
      items: [
        {
          title: "Ansøgning til greyIT",
          thumb: "images/thumbs/ansogning-greyit.webp",
          pdf: "documents/ansogning-greyit.pdf",
          downloadName: "Ansøgning til greyIT.pdf",
          description:
            "Vi skulle skrive en rigtig ansøgning. Jeg søgte praktik hos greyIT og fortæller, hvorfor jeg vil være datatekniker, og hvad jeg har lavet med kode og computere.",
        },
        {
          title: "CV 2026",
          thumb: "images/thumbs/cv-2026.webp",
          pdf: "documents/cv-2026.pdf",
          downloadName: "CV 2026.pdf",
          description: "Mit CV hører sammen med ansøgningen. Det viser min skole, mine sprog, hvad jeg har lavet før, og hvad jeg er god til.",
        },
        {
          title: "Video til greyIT",
          thumb: "images/thumbs/video-greyit-video.webp",
          video: "videos/greyit-video.mp4",
          description: "Vi skulle lave en videoansøgning. Min er til greyIT, og i videoen præsenterer jeg mig selv.",
        },
        {
          title: "Praktik hos greyIT",
          thumb: "images/thumbs/praktik-greyit.webp",
          text: "Jeg kom i praktik hos greyIT i 3 dage.",
        },
      ],
    },
    {
      id: "innovation",
      title: "Innovation",
      items: [
        {
          title: "The Pisker",
          image: "images/projects/the-pisker.webp",
          description:
            "The Pisker er en produktidé fra innovationsforløbet: et piskeris, hvor riset kan tages af og skiftes ud med et andet, der passer til det, man skal lave. Det gør det også nemmere at gøre rent. Piskeriset kan foldes fra 3D til 2D, så det fylder mindre i køkkenet, og det har tre styrker: Neutral, Medium og Extreme. Prototypen er lavet i modellervoks, og brochuren viser, hvordan produktet kunne præsenteres for kunder.",
        },
        {
          title: "AI Groupmanager",
          image: "images/projects/ai-groupmanager-forside.webp",
          cta: { label: "Prøv AI Groupmanager", href: "https://claude.ai/artifact/469fkw2yQF3PRTjVxnQe2z" },
          description:
            "AI Groupmanager er en app til gruppearbejde. Man laver en gruppe, fortæller hvad man er god til, og så fordeler appen opgaverne efter evner, holder styr på deadlines og sender påmindelser. Der er en gratis version med reklamer og et abonnement til virksomheder.",
        },
        {
          title: "En gruppe i AI Groupmanager",
          image: "images/projects/ai-groupmanager-gruppe.webp",
          description:
            "I eksemplet arbejder fire elever på et danskprojekt om klimaet. Øverst er påmindelser, og AI forslagene viser, hvem der bør tage hvilke opgaver, så arbejdet bliver fordelt fair.",
        },
        {
          title: "Overblik over opgaverne",
          image: "images/projects/ai-groupmanager-overblik.webp",
          description:
            "Overblikket viser, hvilke opgaver der ikke er startet, er i gang eller er færdige. Hver opgave har et tidsbudget, og man kan bede om mere tid, hvis man ikke når det.",
        },
      ],
    },
    {
      id: "arbejdspladskultur",
      title: "Arbejdspladskultur",
      items: [
        {
          title: "Video om arbejdspladskultur",
          thumb: "images/thumbs/video-arbejdspladskultur.webp",
          video: "videos/arbejdspladskultur.mp4",
          description:
            "Vi skulle være én, der filmede, én, der stoppede konflikten, og to, der skulle diskutere noget kontroversielt, så de blev uvenner.",
        },
      ],
    },
    {
      id: "blokprogrammering",
      title: "Blokprogrammering",
      items: [
        {
          title: "Sanin Benzin (Scratchspil)",
          image: "images/projects/sanin-benzin.png",
          cta: { label: "Spil det på Scratch", href: "https://scratch.mit.edu/projects/1391909730/" },
          description:
            "Vi skulle kode et eventyr i Scratch. Mit hedder Sanin Benzin og handler om helten Sanin, som skal hente sin benzin tilbage fra skurken Torben. Her er historien.\n\nDer var engang en modig helt ved navn Sanin, som boede på sin rumbase. En dag stjal den onde skurk Torben alt rumskibets benzin. Sanin kiggede på regningen og blev meget sur over, at det var over 100 liter benzin med de nye priser! Han vidste, at han måtte rejse ud i det store, mørke rum for at finde benzinen. Sanin fløj ud i den første del af rummet. Her skulle han lede efter en gemt knap, som var gemt i rummet. Da han fandt knappen og trykkede på den, blev han teleporteret tættere på Torbens base. Derefter kom han til det næste sted, hvor han igen skulle finde en skjult knap. Da knappen blev fundet, teleporterede den ham endnu tættere på Torbens base. Til sidst fandt han den sidste hemmelige knap lige uden for Torbens hule. Knappen teleporterede ham direkte ind til hulen, hvor den store bossfight mod Torben ventede. Sanin vandt kampen, fik sin dyrebare benzin tilbage og fløj glad og stolt hjem til rumbasen.",
        },
        {
          title: "Flowchart til Sanin Benzin",
          image: "images/projects/sanin-benzin-flowchart.png",
          description:
            "Inden jeg kodede spillet, lavede jeg et flowchart, der viser, hvordan det hænger sammen: knapperne, der teleporterer Sanin, hulevagten, hvor man kan slås eller betale med guldmønter, og bossfighten mod Torben. Taber man, starter man forfra.",
        },
      ],
    },
    {
      id: "ud-over-rampen",
      title: "Ud over rampen",
      items: [
        {
          title: "Ud over rampen",
          thumb: "images/thumbs/video-en-sund-fremtid.webp",
          video: "videos/en-sund-fremtid.mp4",
        },
      ],
    },
    {
      id: "en-sund-fremtid",
      title: "En sund fremtid",
      items: [
        {
          title: "Budget: Flyt hjemmefra",
          thumb: "images/thumbs/flyt-hjemmefra-budget.webp",
          pdf: "documents/flyt-hjemmefra-budget.pdf",
          downloadName: "Flyt hjemmefra budget.pdf",
          description:
            "Vi skulle lave et budget for én måned, som hvis vi flyttede hjemmefra. Jeg fandt rigtige priser på bolig, mad og transport, og mit budget endte med et overskud.",
        },
        {
          title: "Kommentar om sundhed",
          thumb: "images/thumbs/debatindlaeg-jeg-tager-til-traening.webp",
          pdf: "documents/debatindlaeg-jeg-tager-til-traening.pdf",
          downloadName: "Kommentar om sundhed.pdf",
          description:
            "Vi skulle kommentere et debatindlæg om unge og træning. Jeg skriver, at sociale medier giver unge urealistiske mål for deres krop, og at voksne burde holde mere øje med dem.",
        },
      ],
    },
    {
      id: "gys",
      title: "GYS!",
      items: [
        {
          title: "Plakat: Fuglemanden",
          image: "images/projects/fuglemanden-plakat.webp",
          description:
            "Vi skulle lave en plakat om gyseren Fuglemanden af Sarah Engell. Jeg brugte røde blodbogstaver, ravne og en bange pige for at gøre den uhyggelig.",
        },
        {
          title: "Fuglemanden: analyse",
          thumb: "images/thumbs/fuglemanden-analyse.webp",
          pdf: "documents/fuglemanden-analyse.pdf",
          downloadName: "Fuglemanden analyse.pdf",
          description:
            "Vi skulle analysere Fuglemanden. Jeg skriver om, hvad en graphic novel er, hvad der gør en gyser uhyggelig, og hvordan Fuglemanden er en stemme i Barbaras hoved.",
        },
      ],
    },
    {
      id: "min-virksomhed",
      title: "Min virksomhed",
      items: [
        {
          title: "EliteTransit",
          thumb: "images/thumbs/elitetransit-min-virksomhed.webp",
          pdf: "documents/elitetransit-min-virksomhed.pdf",
          downloadName: "EliteTransit.pdf",
          description:
            "EliteTransit er en forretningsidé, jeg lavede sammen med Sanin. Idéen er en app og et børnekort i samarbejde med kommunen, så børn fra familier med lav indkomst kan blive kørt en tur i deres drømmebil.",
        },
        {
          title: "Reklamevideo for DrømmeTur",
          thumb: "images/thumbs/video-elitetransit-reklame.webp",
          video: "videos/elitetransit-reklame.mp4",
          description:
            "Vi skulle lave en reklame for vores virksomhed. Sanin og jeg lavede en video for appen DrømmeTur, som viser bilerne, hvordan appen virker, og hvad det koster.",
        },
      ],
    },
    {
      id: "min-foerste-kunde",
      title: "Min første kunde",
      items: [
        {
          title: "Mail til min første kunde",
          image: "images/projects/min-foerste-kunde-mail.png",
          description:
            "Vi skulle skrive en mail til vores første kunde. I mailen fortæller vi en mor om DrømmeTur, hvad det koster, og vi tilbyder hendes søn en gratis prøvetur.",
        },
        {
          title: "vilaverhjemmesider",
          thumb: "images/thumbs/vilaverhjemmesider.webp",
          site: "kunde/vilaverhjemmesider.html",
          fullWidth: true,
          description:
            "Hjemmesiden for vores webbureau vilaverhjemmesider. Med knappen Tilpas nederst kan man selv skifte tema, farver, tekstur og skrifttype.",
        },
        {
          title: "vilaverhjemmesider (organisk version)",
          thumb: "images/thumbs/vilaverhjemmesider_organisk.webp",
          site: "kunde/vilaverhjemmesider_organisk.html",
          fullWidth: true,
          description:
            "En vildere udgave af bureauets hjemmeside med dyr, blade og bølger, som passer til vores første kunde, en zoo.",
        },
        {
          title: "Vranderup Zoo",
          thumb: "images/thumbs/vranderup_zoo.webp",
          site: "kunde/vranderup_zoo.html",
          fullWidth: true,
          description:
            "Hjemmesiden vi lavede til vores første kunde, Vranderup Zoo. Den viser dyrene, åbningstider, billetpriser, arrangementer, et kort over zooen og et galleri.",
        },
      ],
    },
  ],
  gf2: [],
  // Fritid is split into groups, shown as a second row of tabs. Each group has its own subjects.
  fritid: [
    {
      id: "roblox-spil",
      title: "Roblox spil",
      tab: "Roblox",
      note: "Disse projekter er kodet af Claude Code.",
      subjects: [
        {
          id: "untitled-halloween-incremental",
          title: "Untitled Halloween Incremental",
          items: [
            {
              title: "Untitled Halloween Incremental",
              image: "images/projects/roblox-halloween-incremental.webp",
              description:
                "Et incremental spil på Roblox med Halloween tema. Man går rundt på Spooky Street, banker på døre og samler slik, som man bruger på upgrades, pets og æg. Der er også events som Pumpkin King, Candy Rain og Ghost Hunt.",
            },
            {
              title: "Spooky Street",
              image: "images/projects/roblox-halloween-street.webp",
              description:
                "Spillet foregår på Spooky Street. Til venstre er menuerne med fx pets, shop, upgrades og rebirth, og øverst kan man se, hvornår de næste events starter.",
            },
            {
              title: "Bank på døren",
              image: "images/projects/roblox-halloween-knock.webp",
              description: "Man går hen til husene og banker på døren for at få slik.",
            },
            {
              title: "Butikken",
              image: "images/projects/roblox-halloween-shop.webp",
              description:
                "I butikken kan man købe bundles med Robux eller tokens, fx Witch's Bundle med æg, golden og spins.",
            },
            {
              title: "Et æg",
              image: "images/projects/roblox-halloween-egg.webp",
              description: "Æggene står i en slikverden med slikkepinde og candy canes. Når man åbner et, får man en pet.",
            },
            {
              title: "Ægget åbner",
              image: "images/projects/roblox-halloween-egg-open.webp",
              description: "Ægget revner og eksploderer i farver, lige før man ser, hvilken pet man har fået.",
            },
            {
              title: "Huge Candy Cat",
              image: "images/projects/roblox-halloween-huge-cat.webp",
              description: "Med held kan man få en sjælden pet. Huge Candy Cat får man kun 1 ud af 100 gange.",
            },
          ],
        },
        {
          id: "upgrade-tree-incremental",
          title: "Upgrade Tree Incremental",
          items: [
            {
              title: "Upgrade Tree Incremental",
              image: "images/projects/roblox-upgrade-tree.webp",
              description:
                "Et incremental spil på Roblox, hvor man opgraderer et træ for at komme videre. Der er 6 øer med hver sin valuta: penge, gems, krystaller, stjerner, flux og super gems. Eliksirer giver dobbelt held, fart og flere penge, og man tjener også, mens man er offline. I butikken kan man købe gamepasses som Double Flux og +10 Speed, og spillet har haft over 680 besøg.",
            },
            {
              title: "Billede fra spillet",
              image: "images/projects/roblox-upgrade-tree-ingame.webp",
              description:
                "Sådan ser spillet ud indefra. Til højre kan man se alle valutaerne, til venstre er menuerne, og i midten står leaderboards med de bedste spillere.",
            },
            {
              title: "Leaderboards",
              image: "images/projects/roblox-upgrade-tree-leaderboards.webp",
              description:
                "I midten af spillet står 8 leaderboards over de bedste spillere på alle servere: Money Earned, Gems, Crystals, Stars, Flux, Rebirths, Playtime og Robux Spent.",
            },
          ],
        },
        {
          id: "slice-it",
          title: "Slice it!",
          items: [
            {
              title: "Slice it!",
              image: "images/projects/roblox-slice-it.webp",
              description:
                "Et Roblox spil, hvor man skærer mad og andre ting i stykker og tjener penge. For pengene kan man købe opgraderinger og låse ny mad, knive, skærebrætter og køkkener op.",
            },
            {
              title: "Billede fra spillet",
              image: "images/projects/roblox-slice-it-cutting.webp",
              description:
                "Her er jeg i gang med at skære en Sourdough Loaf. Øverst står, hvad man skærer, hvor mange stykker det skal i, og hvor præcist man skal skære.",
            },
            {
              title: "Opgraderinger",
              image: "images/projects/roblox-slice-it-upgrades.webp",
              description:
                "Opgraderingerne ligger som et net af sekskanter, fx Tip Jar, Quick Hands, Sharp Edge og Heavy Hands. I midten kan man rebirthe og få flere penge og shards.",
            },
            {
              title: "Menuen med mad",
              image: "images/projects/roblox-slice-it-food.webp",
              description:
                "I menuen kan man vælge, hvad man vil skære næste gang, og låse ny mad op som Butter Stick og Chocolate Slab. Der er også knive, skærebrætter, køkkener og lyde at samle på.",
            },
          ],
        },
      ],
    },
    {
      id: "minecraft-plugins",
      title: "Minecraft plugins",
      tab: "Minecraft",
      note: "Disse projekter er kodet af Claude Code.",
      subjects: [
        {
          id: "kitpvpcustom",
          title: "KitPVPCustom",
          items: [
            {
              title: "KitPVPCustom",
              image: "images/projects/kitpvp-spillere.webp",
              cta: { label: "Se serverens shop", href: "https://ttrakss.craftingstore.net" },
              description:
                "KitPVPCustom er min egen Minecraft server med KitPVP. Om aftenen er der i gennemsnit 50 spillere online. På billedet ses listen over spillere, og nederst står jeg som Owner.",
            },
            {
              title: "Custom Weapons",
              image: "images/projects/kitpvp-vaaben.webp",
              description:
                "Serveren har over 100 custom våben fordelt på 3 sider, fx sværd, økser, buer, armbrøster og stave.",
            },
            {
              title: "Indtjening på Stripe",
              image: "images/projects/kitpvp-stripe.webp",
              description:
                "Spillerne kan købe ting i serverens shop, og betalingerne går gennem Stripe. På 1 måned har jeg tjent 2.600 kr på serveren fra 35 betalinger.",
            },
          ],
        },
      ],
    },
    {
      id: "hjemmesider-spil",
      title: "Hjemmesider/spil",
      tab: "Web/spil",
      note: "Disse projekter er kodet af Claude Code.",
      subjects: [
        {
          id: "pocket-arcade",
          title: "Pocket Arcade",
          items: [
            {
              title: "Pocket Arcade",
              image: "images/projects/pocket-arcade-forside.webp",
              cta: { label: "Spil Pocket Arcade", href: "https://claude.ai/artifact/UQtpZRNHC4Q5WXq7AXzcyz" },
              description:
                "Pocket Arcade er en hjemmeside med over 140 spil, som virker offline på både telefon og computer. Der er klassikere som Snake, Tetris og Pong, puslespil, brætspil mod computeren, kortspil, idle spil og spil inspireret af Roblox. Man kan installere den som en app, og der er daglige quests, en profil og en shop med temaer og musik.",
            },
            {
              title: "Pet Kingdom",
              image: "images/projects/pocket-arcade-pet-kingdom.webp",
              description:
                "Pet Kingdom er et af de store spil i Pocket Arcade. Ens pets smadrer mønter, kister og pengeskabe, man udklækker æg og låser nye zoner op, og der er også et juleevent.",
            },
          ],
        },
        {
          id: "swaptoria",
          title: "Swaptoria",
          items: [
            {
              title: "Swaptoria",
              image: "images/projects/swaptoria-forside.webp",
              cta: { label: "Se Swaptoria", href: "https://claude.ai/artifact/CkHmkvbcJMtyfYQSD3gguk" },
              description:
                "Swaptoria er en hjemmeside, hvor man kan bytte ting fra Roblox spil som Pet Simulator 99, Blox Fruits og Adopt Me. Man lægger op, hvad man har, og skriver, hvad man gerne vil have, og så bytter man inde i spillet. Der er en byttelommeregner, anmeldelser, chat og en side om sikkerhed.\n\nDet blev aldrig til noget rigtigt, fordi det ikke var tilladt. Det var bare et projekt, hvor jeg ville se, hvordan sådan en side kunne laves.",
            },
            {
              title: "Find ting at bytte",
              image: "images/projects/swaptoria-browse.webp",
              description:
                "Her kan man se alle tilbud og sortere efter spil og type. Hver ting har en værdi, så man kan se, om en byttehandel er fair.",
            },
            {
              title: "En ting på siden",
              image: "images/projects/swaptoria-vare.webp",
              description:
                "Når man åbner en ting, kan man se den laveste pris, hvor mange tilbud der er, og hvordan værdien har ændret sig. Man kan også sætte en prisalarm.",
            },
          ],
        },
      ],
    },
  ],
};

// GF1 dansk faglig: the Danish assignments collected in one tab. It reuses the
// items from the other folders (they stay there too), so nothing is stored twice.
function gf1Items(subjectId, ...titles) {
  const subject = PROJECTS.gf1.find((s) => s.id === subjectId);
  if (!subject) return [];
  return titles.length ? subject.items.filter((item) => titles.includes(item.title)) : subject.items;
}

PROJECTS.dansk = [
  { id: "nyhedsartikel", title: "Nyhedsartikel", items: gf1Items("danmark-foer-nu") },
  { id: "portraetartikel", title: "Portrætartikel", items: gf1Items("kolding", "Portrætartikel: Jesper Buch") },
  { id: "videoansoegning", title: "Videoansøgning", items: gf1Items("laereplads-vfu", "Video til greyIT") },
  { id: "ansoegning-cv", title: "Ansøgning + CV", items: gf1Items("laereplads-vfu", "Ansøgning til greyIT", "CV 2026") },
  { id: "kod-et-eventyr", title: "Kod et eventyr", items: gf1Items("blokprogrammering") },
  { id: "fuglemanden", title: "Fuglemanden", items: gf1Items("gys") },
  { id: "kommentar-sundhed", title: "Kommentar på sundhed", items: gf1Items("en-sund-fremtid", "Kommentar om sundhed") },
  { id: "reklame", title: "Reklame", items: gf1Items("min-virksomhed", "Reklamevideo for DrømmeTur") },
];

// A short text shown at the top of a tab in the drawer
const TAB_NOTES = {
  dansk: "GF1 dansk faglig: mine danskopgaver fra GF1 samlet ét sted.",
};

const drawer = document.getElementById("projectDrawer");
const subjectPage = document.getElementById("subjectPage");

if (drawer && subjectPage) {
  const tabs = drawer.querySelectorAll(".drawer__tab");
  const listView = drawer.querySelector('[data-view="list"]');
  const subjectBack = subjectPage.querySelector("[data-subject-back]");
  const subjectPeriodLabel = subjectPage.querySelector("[data-subject-period]");
  const subjectTitle = subjectPage.querySelector("[data-subject-title]");
  const subjectContent = subjectPage.querySelector("[data-subject-content]");
  const allFilter = subjectPage.querySelector("[data-all-filter]");
  let activePeriod = "gf1";
  const activeGroupId = {}; // chosen sub tab per period
  const subTabsView = drawer.querySelector("[data-subtabs]");
  let activeSubjectId = null;

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightboxImg.classList.remove("is-zoomed");
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.classList.remove("is-zoomed");
  }

  if (lightbox) {
    lightbox.addEventListener("click", closeLightbox);
    lightboxImg.addEventListener("click", (e) => {
      e.stopPropagation();
      lightboxImg.classList.toggle("is-zoomed");
    });
    lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        closeLightbox();
      });
    });
  }

  const pdfLightbox = document.getElementById("pdfLightbox");
  const pdfLightboxEmbed = document.getElementById("pdfLightboxEmbed");

  function openPdfLightbox(src) {
    if (!pdfLightbox || !pdfLightboxEmbed) return;
    pdfLightboxEmbed.src = src + "#view=Fit";
    pdfLightbox.classList.add("is-open");
    pdfLightbox.setAttribute("aria-hidden", "false");
  }

  function closePdfLightbox() {
    if (!pdfLightbox) return;
    pdfLightbox.classList.remove("is-open");
    pdfLightbox.setAttribute("aria-hidden", "true");
    pdfLightboxEmbed.src = "";
  }

  if (pdfLightbox) {
    pdfLightbox.addEventListener("click", closePdfLightbox);
    pdfLightbox.querySelectorAll("[data-pdf-lightbox-close]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        closePdfLightbox();
      });
    });
    pdfLightbox.querySelector(".pdf-lightbox__panel").addEventListener("click", (e) => {
      e.stopPropagation();
    });
  }

  // A period is "grouped" when its entries have their own subjects (like Fritid)
  function isGrouped(period) {
    return (PROJECTS[period] || []).some((entry) => Array.isArray(entry.subjects));
  }

  function findGroup(period, groupId) {
    const groups = PROJECTS[period] || [];
    return groups.find((g) => g.id === groupId) || groups[0];
  }

  // Every subject on the site, with the period and group it lives in
  function allSubjectEntries() {
    const entries = [];
    Object.keys(PROJECTS).forEach((period) => {
      PROJECTS[period].forEach((entry) => {
        if (Array.isArray(entry.subjects)) {
          entry.subjects.forEach((subject) => entries.push({ period, subject, group: entry }));
        } else {
          entries.push({ period, subject: entry, group: null });
        }
      });
    });
    return entries;
  }

  function renderSubTabs(period) {
    subTabsView.innerHTML = "";
    subTabsView.hidden = !isGrouped(period);
    if (subTabsView.hidden) return;

    const active = findGroup(period, activeGroupId[period]);
    PROJECTS[period].forEach((group) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "drawer__subtab";
      btn.setAttribute("role", "tab");
      btn.textContent = group.tab || group.title;
      btn.title = group.title;
      btn.classList.toggle("is-active", group === active);
      btn.setAttribute("aria-selected", String(group === active));
      btn.addEventListener("click", () => {
        activeGroupId[period] = group.id;
        renderSubjectList(period, true);
      });
      subTabsView.appendChild(btn);
    });
  }

  // ---------- The drawer as a file explorer ----------
  // Folders (subjects) fold out to show their files (items), with an icon per file type.

  const FILE_TYPES = {
    image: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>'),
    video: icon('<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>'),
    pdf: icon('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>'),
    site: icon('<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'),
    table: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="12" y1="3" x2="12" y2="21"/>'),
    text: icon('<line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/>'),
  };
  const CHEVRON = icon('<polyline points="9 18 15 12 9 6"/>');

  const itemType = (item) =>
    item.video ? "video" : item.pdf ? "pdf" : item.site ? "site" : item.image ? "image" : item.script ? "table" : "text";
  const itemLabel = (item) => item.title || (item.text || "").slice(0, 48) || "Uden titel";
  const itemSearchText = (item) =>
    [item.title, item.description, item.text, ...(item.legend || []).map((l) => l.term)].join(" ");
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

  const searchInput = drawer.querySelector("[data-drawer-search]");
  const statusPeriod = drawer.querySelector("[data-status-period]");
  const statusCounts = drawer.querySelector("[data-status-counts]");
  const statusRight = drawer.querySelector("[data-status-right]");
  const expandedFolders = new Set();

  // Puts <mark> around the part of the text that matches the search
  function highlight(target, text, query) {
    target.textContent = "";
    const at = query ? text.toLowerCase().indexOf(query) : -1;
    if (at < 0) {
      target.textContent = text;
      return;
    }
    const mark = document.createElement("mark");
    mark.textContent = text.slice(at, at + query.length);
    target.append(text.slice(0, at), mark, text.slice(at + query.length));
  }

  function renderSubjectList(period, animate) {
    renderSubTabs(period);
    const group = isGrouped(period) ? findGroup(period, activeGroupId[period]) : null;
    const subjects = group ? group.subjects : PROJECTS[period] || [];
    const query = searchInput.value.trim().toLowerCase();
    listView.innerHTML = "";
    listView.classList.toggle("is-entering", Boolean(animate));

    statusPeriod.textContent = period + (group ? "/" + (group.tab || group.title).toLowerCase() : "");
    statusRight.textContent = query ? 'Søger: "' + searchInput.value.trim() + '"' : "DA · UTF-8";

    const noteText = group ? group.note : TAB_NOTES[period];
    if (noteText) {
      const note = document.createElement("li");
      note.className = "drawer__note";
      note.textContent = noteText;
      listView.appendChild(note);
    }

    if (period === "dansk") {
      const li = document.createElement("li");
      const present = document.createElement("button");
      present.type = "button";
      present.className = "drawer__present";
      present.innerHTML =
        icon('<polygon points="5 3 19 12 5 21 5 3"/>') +
        "<span>Vis alt som slideshow</span><kbd>" + plural(slideCount(), "slide", "slides") + "</kbd>";
      present.addEventListener("click", startSlideshow);
      li.appendChild(present);
      listView.appendChild(li);
    }

    let shownFolders = 0;
    let shownFiles = 0;

    subjects.forEach((subject) => {
      const folderHit = !query || subject.title.toLowerCase().includes(query);
      const fileHits = subject.items.filter((item) => !query || itemSearchText(item).toLowerCase().includes(query));
      if (query && !folderHit && !fileHits.length) return;
      const files = query && !folderHit ? fileHits : subject.items;
      const key = period + "/" + (group ? group.id + "/" : "") + subject.id;
      const open = query ? files.length > 0 : expandedFolders.has(key);

      const li = document.createElement("li");
      li.className = "tree-folder";
      li.style.setProperty("--i", shownFolders);
      li.setAttribute("role", "treeitem");
      li.setAttribute("aria-expanded", String(open));
      li.classList.toggle("is-open", open);

      const row = document.createElement("div");
      row.className = "tree-row";

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "tree-toggle";
      toggle.innerHTML = CHEVRON;
      toggle.setAttribute("aria-label", (open ? "Fold sammen: " : "Fold ud: ") + subject.title);
      toggle.disabled = !subject.items.length;
      toggle.addEventListener("click", () => {
        const nowOpen = !li.classList.contains("is-open");
        li.classList.toggle("is-open", nowOpen);
        li.setAttribute("aria-expanded", String(nowOpen));
        toggle.setAttribute("aria-label", (nowOpen ? "Fold sammen: " : "Fold ud: ") + subject.title);
        if (nowOpen) expandedFolders.add(key);
        else expandedFolders.delete(key);
        // Files are only reachable with the keyboard while the folder is open
        li.querySelectorAll(".tree-file").forEach((b) => (b.tabIndex = nowOpen ? 0 : -1));
      });

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "drawer__subject-btn";
      btn.classList.toggle("is-current", subject.id === activeSubjectId);

      const folderIcon = document.createElement("span");
      folderIcon.className = "drawer__subject-icon";
      folderIcon.innerHTML = SUBJECT_ICON;

      const text = document.createElement("span");
      text.className = "drawer__subject-text";
      highlight(text, subject.title, query);

      const count = document.createElement("span");
      count.className = "drawer__subject-count";
      count.textContent = subject.items.length;

      btn.append(folderIcon, text, count);
      btn.addEventListener("click", () => openSubjectPage(period, subject, group));
      row.append(toggle, btn);

      const filesWrap = document.createElement("div");
      filesWrap.className = "tree-files";
      const fileList = document.createElement("ul");
      fileList.setAttribute("role", "group");
      files.forEach((item) => {
        const type = itemType(item);
        const fileLi = document.createElement("li");
        const fileBtn = document.createElement("button");
        fileBtn.type = "button";
        fileBtn.className = "tree-file";
        fileBtn.dataset.type = type;
        fileBtn.tabIndex = open ? 0 : -1;
        const fileIcon = document.createElement("span");
        fileIcon.className = "tree-file__icon";
        fileIcon.innerHTML = FILE_TYPES[type];
        const fileName = document.createElement("span");
        fileName.className = "tree-file__name";
        highlight(fileName, itemLabel(item), query);
        fileBtn.append(fileIcon, fileName);
        fileBtn.addEventListener("click", () => openSubjectPage(period, subject, group, subject.items.indexOf(item)));
        fileLi.appendChild(fileBtn);
        fileList.appendChild(fileLi);
      });
      filesWrap.appendChild(fileList);

      li.append(row, filesWrap);
      listView.appendChild(li);
      shownFolders++;
      shownFiles += files.length;
    });

    if (!shownFolders) {
      const empty = document.createElement("li");
      empty.className = "drawer__empty";
      empty.textContent = query
        ? 'Ingen resultater for "' + searchInput.value.trim() + '".'
        : "Intet tilføjet endnu i " + (group ? group.title : period.toUpperCase()) + ".";
      listView.appendChild(empty);
    }

    statusCounts.textContent = query
      ? plural(shownFolders, "mappe", "mapper") + " · " + plural(shownFiles, "fil", "filer") + " fundet"
      : plural(shownFolders, "mappe", "mapper") + " · " + plural(shownFiles, "fil", "filer");
  }

  searchInput.addEventListener("input", () => renderSubjectList(activePeriod, false));

  function renderItem(item) {
    const card = document.createElement("div");
    card.className = "drawer-item";
    if (item.fullWidth) {
      card.classList.add("drawer-item--full");
    }

    if (item.video) {
      const video = document.createElement("video");
      video.src = item.video;
      video.controls = true;
      video.preload = "metadata";
      video.addEventListener("error", () => {
        video.replaceWith(buildPlaceholder("Videoen kunne ikke indlæses her. Se den på hjemmesiden."));
      });
      card.appendChild(video);
    } else if (item.pdf) {
      const wrap = document.createElement("div");
      wrap.className = "drawer-item__pdf-wrap";

      const embed = document.createElement("embed");
      embed.src = item.pdf + "#view=Fit&toolbar=0";
      embed.type = "application/pdf";
      embed.className = "drawer-item__pdf";
      wrap.appendChild(embed);

      const overlay = document.createElement("button");
      overlay.type = "button";
      overlay.className = "drawer-item__pdf-overlay";
      overlay.setAttribute("aria-label", "Forstør " + item.title);
      overlay.innerHTML = "<span>" + ICONS.zoom + "Klik for at forstørre</span>";
      overlay.addEventListener("click", () => openPdfLightbox(item.pdf, item.title));
      wrap.appendChild(overlay);

      card.appendChild(wrap);
    } else if (item.image) {
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.title;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        img.replaceWith(buildPlaceholder());
      });
      img.addEventListener("click", () => openLightbox(item.image, item.title));
      card.appendChild(img);
    } else if (item.script) {
      const scrollWrap = document.createElement("div");
      scrollWrap.className = "drawer-item__table-wrap";

      const table = document.createElement("table");
      table.className = "drawer-item__table";

      const thead = document.createElement("thead");
      const headRow = document.createElement("tr");
      ["Panel", "Billede (Hvad vi ser)", "Tekst (Hvad du siger)", "Tid"].forEach((label) => {
        const th = document.createElement("th");
        th.textContent = label;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement("tbody");
      item.script.forEach((row) => {
        const tr = document.createElement("tr");
        [row.panel, row.billede, row.tekst, row.tid].forEach((value) => {
          const td = document.createElement("td");
          td.textContent = value;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);

      scrollWrap.appendChild(table);
      card.appendChild(scrollWrap);
    } else if (item.site) {
      // A live, clickable preview of a whole website
      const siteUrl = item.site;
      const frameWrap = document.createElement("div");
      frameWrap.className = "drawer-item__site";
      const bar = document.createElement("div");
      bar.className = "window__bar";
      bar.innerHTML = '<span class="window__dots" aria-hidden="true"><i></i><i></i><i></i></span>';
      const barName = document.createElement("span");
      barName.className = "window__name";
      barName.textContent = item.title;
      bar.appendChild(barName);
      const frame = document.createElement("iframe");
      frame.src = siteUrl;
      frame.title = item.title;
      frame.loading = "lazy";
      frameWrap.append(bar, frame);
      card.appendChild(frameWrap);
      item.siteUrl = siteUrl;
    } else if (item.text) {
      card.classList.add("drawer-item--note");
    } else {
      card.appendChild(buildPlaceholder());
    }

    // The text part of a card: what kind of thing it is, the title, the text
    // split into short paragraphs, an explanation list and the buttons.
    const body = document.createElement("div");
    body.className = "drawer-item__body";

    if (item.title) {
      const heading = document.createElement("h4");
      heading.textContent = item.title;
      body.appendChild(heading);
    }

    if (item.text) {
      const note = document.createElement("p");
      note.className = "drawer-item__note";
      note.textContent = item.text;
      body.appendChild(note);
    }

    if (item.description) {
      body.appendChild(buildDescription(item.description));
    }

    if (item.legend) {
      const legendWrap = document.createElement("div");
      legendWrap.className = "drawer-item__legend-wrap";
      const legendTitle = document.createElement("p");
      legendTitle.className = "drawer-item__section-title";
      legendTitle.textContent = "Forklaring";
      const dl = document.createElement("dl");
      dl.className = "drawer-item__legend";
      item.legend.forEach((entry) => {
        const row = document.createElement("div");
        const dt = document.createElement("dt");
        dt.textContent = entry.term;
        const dd = document.createElement("dd");
        dd.textContent = entry.definition;
        row.append(dt, dd);
        dl.appendChild(row);
      });
      legendWrap.append(legendTitle, dl);
      body.appendChild(legendWrap);
    }

    // All buttons in one row at the bottom
    const actions = document.createElement("div");
    actions.className = "drawer-item__actions";

    if (item.cta) {
      const cta = document.createElement("a");
      cta.href = item.cta.href;
      if (/^https?:\/\//.test(item.cta.href)) {
        cta.target = "_blank";
        cta.rel = "noopener";
      }
      cta.className = "drawer-item__cta";
      cta.textContent = item.cta.label;
      cta.insertAdjacentHTML("beforeend", /^https?:\/\//.test(item.cta.href) ? ICONS.external : ICONS.arrowRight);
      actions.appendChild(cta);
    }

    if (item.site) {
      const siteLink = document.createElement("a");
      siteLink.href = item.siteUrl;
      siteLink.target = "_blank";
      siteLink.rel = "noopener";
      siteLink.className = "drawer-item__action";
      siteLink.innerHTML = ICONS.external + "Åbn hjemmesiden i nyt vindue";
      actions.appendChild(siteLink);
    }

    if (item.pdf) {
      const link = document.createElement("a");
      link.href = item.pdf;
      link.target = "_blank";
      link.rel = "noopener";
      link.className = "drawer-item__action";
      link.innerHTML = ICONS.external + "Åbn PDF";
      actions.appendChild(link);

      const downloadLink = document.createElement("a");
      downloadLink.href = item.pdf;
      downloadLink.download = item.downloadName || item.pdf.split("/").pop();
      downloadLink.className = "drawer-item__action";
      downloadLink.innerHTML = ICONS.download + "Download";
      actions.appendChild(downloadLink);
    }

    if (actions.children.length) body.appendChild(actions);
    card.appendChild(body);

    return card;
  }

  // Long texts are split into short paragraphs, and very long ones fold in
  // behind a "Læs mere" button so the card stays easy to look at.
  function buildDescription(text) {
    const wrap = document.createElement("div");
    wrap.className = "drawer-item__description";
    // A blank line ("\n\n") always starts a new paragraph. Inside each block, split after
    // . ! or ? when the next sentence starts with a capital letter (so "1.499 kr. om" stays whole)
    const paragraphs = [];
    text.split(/\n\s*\n/).forEach((block) => {
      const sentences = block.trim().split(/(?<=[.!?])\s+(?=[A-ZÆØÅ"”])/);
      let current = "";
      sentences.forEach((sentence) => {
        if (current && (current + " " + sentence).length > 260) {
          paragraphs.push(current);
          current = sentence;
        } else {
          current = current ? current + " " + sentence : sentence;
        }
      });
      if (current) paragraphs.push(current);
    });

    paragraphs.forEach((para, i) => {
      const p = document.createElement("p");
      p.textContent = para;
      if (i > 0 && text.length > 420) p.classList.add("is-extra");
      wrap.appendChild(p);
    });

    if (text.length > 420 && paragraphs.length > 1) {
      wrap.classList.add("is-collapsed");
      const more = document.createElement("button");
      more.type = "button";
      more.className = "drawer-item__more";
      more.textContent = "Læs mere";
      more.addEventListener("click", () => {
        const collapsed = wrap.classList.toggle("is-collapsed");
        more.textContent = collapsed ? "Læs mere" : "Vis mindre";
      });
      wrap.appendChild(more);
    }
    return wrap;
  }

  function buildPlaceholder(text = "Billedet er endnu ikke lagt op") {
    const div = document.createElement("div");
    div.className = "drawer-item__placeholder";
    div.innerHTML = PLACEHOLDER_ICON;
    const span = document.createElement("span");
    span.textContent = text;
    div.appendChild(span);
    return div;
  }

  function setActiveTab(period) {
    activePeriod = period;
    tabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.period === period));
    renderSubjectList(period, true);
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setActiveTab(tab.dataset.period));
  });

  function openDrawer(period) {
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    setActiveTab(period || "gf1");
  }

  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
  }

  // The open subject lives in the address, like #/gf1/min-foerste-kunde, so the
  // browser's back arrow and refreshing the page both work as expected.
  function subjectHash(period, subject, group) {
    return "#/" + [period, group && group.id, subject.id].filter(Boolean).join("/");
  }

  function findSubjectByHash(hash) {
    let wanted = hash;
    try {
      wanted = decodeURIComponent(hash);
    } catch (e) {}
    if (!wanted.startsWith("#/")) return null;
    return allSubjectEntries().find((e) => subjectHash(e.period, e.subject, e.group) === wanted) || null;
  }

  let shownHash = null;
  let frontPageScroll = 0;

  // focusIndex (optional): jump to that item on the page, used by the files in the drawer
  function openSubjectPage(period, subject, group, focusIndex) {
    const hash = subjectHash(period, subject, group);
    if (location.hash !== hash) {
      // Remember how many subject pages deep we are, so Tilbage can return to the front page
      const depth = ((history.state && history.state.subjectDepth) || 0) + 1;
      try {
        history.pushState({ subjectDepth: depth }, "", hash);
      } catch (e) {}
    }
    showSubjectPage(period, subject, group);
    if (focusIndex >= 0) spotlightItem(focusIndex + (group && group.note ? 1 : 0));
  }

  // Scroll an item into view and make it glow for a moment
  function spotlightItem(index) {
    const card = subjectContent.querySelectorAll(".drawer-item")[index];
    if (!card) return;
    let following = true;
    const scrollToCard = () => {
      if (following) card.scrollIntoView({ block: "start" });
    };
    // Pictures above the item push it down as they load, so keep it in view until
    // they have, unless the visitor starts scrolling on their own
    const stopFollowing = () => (following = false);
    subjectPage.addEventListener("wheel", stopFollowing, { once: true, passive: true });
    subjectPage.addEventListener("touchstart", stopFollowing, { once: true, passive: true });
    setTimeout(stopFollowing, 4000);
    subjectContent.querySelectorAll("img, video").forEach((media) => {
      if (!(card.compareDocumentPosition(media) & Node.DOCUMENT_POSITION_PRECEDING)) return;
      if (media.tagName === "IMG") media.loading = "eager";
      media.addEventListener(media.tagName === "IMG" ? "load" : "loadedmetadata", scrollToCard, { once: true });
    });
    requestAnimationFrame(() => {
      scrollToCard();
      card.classList.remove("is-spotlit");
      void card.offsetWidth;
      card.classList.add("is-spotlit");
    });
  }

  function showSubjectPage(period, subject, group) {
    const hash = subjectHash(period, subject, group);
    closeDrawer();
    if (shownHash === hash && !subjectPage.hidden) return;
    if (subjectPage.hidden) frontPageScroll = window.scrollY;
    shownHash = hash;
    activePeriod = period;
    activeSubjectId = subject.id;
    if (group) activeGroupId[period] = group.id;
    // The open subject's folder is folded out next time the drawer opens
    expandedFolders.add(period + "/" + (group ? group.id + "/" : "") + subject.id);
    subjectPage.scrollTop = 0;
    subjectPeriodLabel.textContent = "projekter/" + period + "/" + (group ? group.title.toLowerCase() + "/" : "");
    subjectTitle.textContent = subject.title;
    allFilter.hidden = true;
    subjectContent.innerHTML = "";
    if (group && group.note) {
      subjectContent.appendChild(renderItem({ text: group.note, fullWidth: true }));
    }
    if (subject.items.length) {
      subject.items.forEach((item) => subjectContent.appendChild(renderItem(item)));
    } else {
      const empty = document.createElement("p");
      empty.className = "subject-page__empty";
      empty.textContent = "Der er ikke tilføjet indhold her endnu.";
      subjectContent.appendChild(empty);
    }
    widenLoneCards();
    subjectPage.hidden = false;
    document.body.classList.add("subject-open");
    window.scrollTo(0, 0);
  }

  // One item per row, stacked under each other, each with its picture on the
  // left and the text on the right (full width items like websites stay as they are)
  function widenLoneCards() {
    subjectContent.querySelectorAll(".drawer-item:not(.drawer-item--full)").forEach((card) => {
      card.classList.add("drawer-item--wide");
    });
  }

  // Tilbage (and Escape) go back to the front page
  function closeSubjectPage() {
    const depth = (history.state && history.state.subjectDepth) || 0;
    if (depth > 0) {
      history.go(-depth); // the popstate handler then hides the page
    } else {
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch (e) {}
      hideSubjectPage();
    }
  }

  function hideSubjectPage() {
    if (subjectPage.hidden) return;
    subjectPage.hidden = true;
    shownHash = null;
    document.body.classList.remove("subject-open");
    window.scrollTo({ top: frontPageScroll, behavior: "instant" });
  }

  // Show whatever the address points at (after back/forward, a refresh or an edited link)
  function syncWithAddress() {
    const slide = slideFromHash(location.hash);
    if (slide >= 0) {
      hideSubjectPage();
      if (slideshow.hidden) showSlideshow(slide);
      else goToSlide(slide);
      return;
    }
    hideSlideshow();
    if (location.hash === ALL_HASH) {
      showAllProjects();
      return;
    }
    const entry = findSubjectByHash(location.hash);
    if (entry) showSubjectPage(entry.period, entry.subject, entry.group);
    else if (location.hash.startsWith("#/") || !subjectPage.hidden) hideSubjectPage();
  }

  window.addEventListener("popstate", syncWithAddress);
  window.addEventListener("hashchange", syncWithAddress);

  // A project shown as a little window: a readable name in the title bar, a
  // picture (or the icons of what's inside, when there is no picture) and the folder.
  function buildProjectCard(period, subject, group, name) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "file-card";
    card.setAttribute("aria-label", "Åbn " + subject.title);

    const bar = document.createElement("span");
    bar.className = "window__bar";
    bar.innerHTML = '<span class="window__dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    const title = document.createElement("span");
    title.className = "window__name file-card__name";
    title.textContent = name || subject.title;
    bar.appendChild(title);
    card.appendChild(bar);

    const media = document.createElement("span");
    media.className = "file-card__media";
    const cover = subject.items.find((item) => item.image);
    if (cover) {
      const img = document.createElement("img");
      img.src = cover.image;
      img.alt = "";
      img.loading = "lazy";
      media.appendChild(img);
    } else {
      // No picture: show the icons of the things inside instead
      media.classList.add("file-card__media--icons");
      const types = [...new Set(subject.items.map(itemType))];
      if (!types.length) types.push("text");
      types.forEach((type) => {
        const t = document.createElement("span");
        t.className = "tree-file__icon";
        t.dataset.type = type;
        t.innerHTML = FILE_TYPES[type];
        media.appendChild(t);
      });
    }
    card.appendChild(media);

    const caption = document.createElement("span");
    caption.className = "file-card__subject";
    const count = subject.items.length;
    caption.textContent = name
      ? "// " + subject.title
      : "// " + (count ? count + " ting" : "tom indtil videre");
    card.appendChild(caption);

    card.addEventListener("click", () => openSubjectPage(period, subject, group));
    return card;
  }

  // A few projects pinned on the front page
  const FEATURED = [
    { period: "gf1", subject: "kolding", name: "Spiderman i Kolding" },
    { period: "gf1", subject: "blokprogrammering", name: "Sanin Benzin" },
    { period: "gf1", subject: "innovation", name: "The Pisker" },
    { period: "gf1", subject: "intro", name: "Introplakat" },
  ];

  const featuredWrap = document.getElementById("featuredProjects");
  if (featuredWrap) {
    FEATURED.forEach((entry) => {
      const subject = (PROJECTS[entry.period] || []).find((s) => s.id === entry.subject);
      if (subject) featuredWrap.appendChild(buildProjectCard(entry.period, subject, null, entry.name));
    });
  }

  // ---------- "Alle mine projekter": every folder as a card, on its own page ----------
  const ALL_HASH = "#/alle";
  const PERIOD_NAMES = { gf1: "GF1", gf2: "GF2", fritid: "Fritid", dansk: "Dansk" };
  // The buttons beside the title. "Alle" leaves out Dansk, because Dansk only repeats GF1.
  const ALL_FILTERS = [
    { id: "alle", label: "Alle", periods: ["gf1", "gf2", "fritid"] },
    { id: "gf1", label: "GF1", periods: ["gf1"] },
    { id: "gf2", label: "GF2", periods: ["gf2"] },
    { id: "fritid", label: "Fritid", periods: ["fritid"] },
    { id: "dansk", label: "Dansk", periods: ["dansk"] },
  ];
  let allFilterId = "alle";

  const countItems = (periods) =>
    allSubjectEntries()
      .filter((e) => periods.includes(e.period))
      .reduce((sum, e) => sum + e.subject.items.length, 0);

  function openAllProjects() {
    if (location.hash !== ALL_HASH) {
      const depth = ((history.state && history.state.subjectDepth) || 0) + 1;
      try {
        history.pushState({ subjectDepth: depth }, "", ALL_HASH);
      } catch (e) {}
    }
    showAllProjects();
  }

  function showAllProjects() {
    closeDrawer();
    if (shownHash === ALL_HASH && !subjectPage.hidden) return;
    if (subjectPage.hidden) frontPageScroll = window.scrollY;
    shownHash = ALL_HASH;
    activeSubjectId = null;
    subjectPeriodLabel.textContent = "projekter/";
    subjectTitle.textContent = "Alle mine projekter";
    renderAllFilter();
    renderAllProjects();

    subjectPage.hidden = false;
    subjectPage.scrollTop = 0;
    document.body.classList.add("subject-open");
    window.scrollTo(0, 0);
  }

  function renderAllFilter() {
    allFilter.innerHTML = "";
    ALL_FILTERS.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "all-filter__btn" + (f.id === allFilterId ? " is-active" : "");
      btn.setAttribute("aria-pressed", String(f.id === allFilterId));
      btn.textContent = f.label;
      const count = document.createElement("span");
      count.className = "all-filter__count";
      count.textContent = countItems(f.periods);
      btn.appendChild(count);
      btn.addEventListener("click", () => {
        if (allFilterId === f.id) return;
        allFilterId = f.id;
        renderAllFilter();
        renderAllProjects();
        subjectPage.scrollTop = 0;
        window.scrollTo(0, 0);
      });
      allFilter.appendChild(btn);
    });
    allFilter.hidden = false;
  }

  function renderAllProjects() {
    subjectContent.innerHTML = "";
    const filter = ALL_FILTERS.find((f) => f.id === allFilterId) || ALL_FILTERS[0];

    const wrap = document.createElement("div");
    wrap.className = "all-projects";
    if (!countItems(filter.periods)) {
      const empty = document.createElement("p");
      empty.className = "all-projects__empty";
      empty.textContent = "// Der er ingen projekter i " + filter.label + " endnu.";
      wrap.appendChild(empty);
    }
    filter.periods.forEach((period) => {
      const entries = allSubjectEntries().filter((e) => e.period === period);
      if (!entries.length) return;
      const things = entries.reduce((sum, e) => sum + e.subject.items.length, 0);

      const section = document.createElement("section");
      section.className = "all-projects__section";
      const heading = document.createElement("h3");
      heading.className = "all-projects__heading";
      heading.innerHTML = '<span class="section__num">//</span>';
      const count = document.createElement("span");
      count.className = "all-projects__count";
      count.textContent = plural(entries.length, "projekt", "projekter") + " · " + things + " ting";
      heading.append(PERIOD_NAMES[period], count);
      // Every thing in one continuous grid, in the same order as in the portfolio
      const grid = document.createElement("div");
      grid.className = "project-files";
      entries.forEach((e) =>
        e.subject.items.forEach((item, i) => grid.appendChild(buildItemCard(e.period, e.subject, e.group, item, i)))
      );
      section.append(heading, grid);
      wrap.appendChild(section);
    });
    subjectContent.appendChild(wrap);
  }

  // One card per thing. Pictures show the picture, videos show a moving preview,
  // and everything else shows its icon. Clicking jumps straight to that thing.
  const previewItems = new WeakMap();

  // A video is only loaded the first time its card is hovered
  function loadPreview(video) {
    const item = previewItems.get(video);
    if (!item || video.getAttribute("src")) return;
    video.src = item.video;
  }

  function buildItemCard(period, subject, group, item, index) {
    const type = itemType(item);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "file-card";
    card.setAttribute("aria-label", "Åbn " + itemLabel(item));

    const bar = document.createElement("span");
    bar.className = "window__bar";
    bar.innerHTML = '<span class="window__dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    const title = document.createElement("span");
    title.className = "window__name file-card__name";
    title.textContent = itemLabel(item);
    bar.appendChild(title);
    card.appendChild(bar);

    const media = document.createElement("span");
    media.className = "file-card__media";
    if (type === "video") {
      // A still picture from the video; the video itself is only loaded and
      // played (without sound) while you hover the card
      const video = document.createElement("video");
      video.className = "file-card__video";
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "none";
      if (item.thumb) video.poster = item.thumb;
      previewItems.set(video, item);
      card.addEventListener("pointerenter", () => {
        loadPreview(video);
        video.play().catch(() => {});
      });
      card.addEventListener("pointerleave", () => video.pause());
      const badge = document.createElement("span");
      badge.className = "file-card__play";
      badge.innerHTML = icon('<polygon points="6 4 20 12 6 20 6 4"/>');
      media.append(video, badge);
    } else if (type === "image" || item.thumb) {
      // PDFs, websites and texts use a small picture made for them (first page, screenshot, logo)
      const img = document.createElement("img");
      img.src = item.thumb || item.image;
      img.alt = "";
      img.loading = "lazy";
      if (item.thumb) img.className = "file-card__thumb";
      media.appendChild(img);
    } else {
      media.classList.add("file-card__media--icons");
      const t = document.createElement("span");
      t.className = "tree-file__icon";
      t.dataset.type = type;
      t.innerHTML = FILE_TYPES[type];
      media.appendChild(t);
    }
    card.appendChild(media);

    // Which project it belongs to, at the bottom of the card
    const caption = document.createElement("span");
    caption.className = "file-card__subject";
    caption.textContent = "// " + subject.title;
    card.appendChild(caption);

    card.addEventListener("click", () => openSubjectPage(period, subject, group, index));
    return card;
  }

  document.querySelectorAll("[data-open-all]").forEach((btn) => btn.addEventListener("click", openAllProjects));

  document.querySelectorAll("[data-open-drawer]").forEach((btn) => {
    btn.addEventListener("click", () => openDrawer());
  });

  drawer.querySelectorAll("[data-close-drawer]").forEach((el) => {
    el.addEventListener("click", closeDrawer);
  });

  subjectBack.addEventListener("click", closeSubjectPage);

  const subjectOpenDrawerBtn = subjectPage.querySelector("[data-subject-open-drawer]");
  subjectOpenDrawerBtn.addEventListener("click", () => openDrawer(activePeriod));

  document.addEventListener("keydown", (e) => {
    // "/" jumps to the search field while the drawer is open
    if (e.key === "/" && drawer.classList.contains("is-open") && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
      return;
    }
    if (e.key !== "Escape") return;
    if (document.activeElement === searchInput && searchInput.value) {
      searchInput.value = "";
      renderSubjectList(activePeriod, false);
    } else if (pdfLightbox && pdfLightbox.classList.contains("is-open")) {
      closePdfLightbox();
    } else if (lightbox && lightbox.classList.contains("is-open")) {
      closeLightbox();
    } else if (drawer.classList.contains("is-open")) {
      closeDrawer();
    } else if (!subjectPage.hidden) {
      closeSubjectPage();
    }
  });

  function playDiceSound() {
    if (!uiSound.isEnabled()) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Ticks that slow down over time, mimicking a die losing momentum
      const tickTimes = [0, 0.08, 0.15, 0.21, 0.28, 0.37, 0.47, 0.59, 0.73, 0.9, 1.1];
      tickTimes.forEach((offset) => {
        const t = now + offset + Math.random() * 0.015;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = 280 + Math.random() * 480;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.22, t + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.07);
      });

      // Landing thud once it settles
      const thudTime = now + 1.22;
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = "sine";
      thudOsc.frequency.setValueAtTime(150, thudTime);
      thudOsc.frequency.exponentialRampToValueAtTime(60, thudTime + 0.15);
      thudGain.gain.setValueAtTime(0.0001, thudTime);
      thudGain.gain.exponentialRampToValueAtTime(0.35, thudTime + 0.01);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, thudTime + 0.2);
      thudOsc.connect(thudGain);
      thudGain.connect(ctx.destination);
      thudOsc.start(thudTime);
      thudOsc.stop(thudTime + 0.22);

      setTimeout(() => ctx.close(), 1700);
    } catch (e) {
      // Web Audio not available — fail silently
    }
  }

  const randomBtn = drawer.querySelector("#randomBtn");
  const randomDice = randomBtn.querySelector(".drawer__random-dice");
  const diceFlash = document.getElementById("diceFlash");

  randomBtn.addEventListener("click", () => {
    // Dansk only repeats items from GF1, so it's left out to keep the odds fair
    const allSubjects = allSubjectEntries().filter((entry) => entry.period !== "dansk");
    if (!allSubjects.length) return;

    randomDice.classList.remove("is-rolling");
    void randomDice.offsetWidth;
    randomDice.classList.add("is-rolling");
    playDiceSound();

    const pick = allSubjects[Math.floor(Math.random() * allSubjects.length)];

    setTimeout(() => {
      openSubjectPage(pick.period, pick.subject, pick.group);
      if (diceFlash) {
        diceFlash.classList.remove("is-active");
        void diceFlash.offsetWidth;
        diceFlash.classList.add("is-active");
      }
    }, 1250);
  });

  // ---------- Slideshow of the Dansk tab ----------
  // Slide 1 is an overview of every assignment, then one slide per item.
  const slideshow = document.getElementById("slideshow");
  const slidesStage = slideshow.querySelector("[data-slides-stage]");
  const slidesCount = slideshow.querySelector("[data-slides-count]");
  const slidesProgress = slideshow.querySelector("[data-slides-progress]");
  const slidesPrev = slideshow.querySelector("[data-slides-prev]");
  const slidesNext = slideshow.querySelector("[data-slides-next]");
  const SLIDES_HASH = "#/dansk/slides";
  let slides = [];
  let slideIndex = 0;

  function slideCount() {
    return 1 + PROJECTS.dansk.reduce((sum, folder) => sum + folder.items.length, 0);
  }

  function buildSlides() {
    slides = [{ overview: true }];
    PROJECTS.dansk.forEach((folder, folderIndex) => {
      folder.firstSlide = slides.length;
      folder.items.forEach((item, i) =>
        slides.push({ folder, folderIndex, item, part: i + 1, parts: folder.items.length })
      );
    });
  }

  function renderOverview() {
    const wrap = document.createElement("div");
    wrap.className = "slide slide--overview";
    const title = document.createElement("h2");
    title.className = "slide__title";
    title.textContent = "GF1 dansk faglig";
    const intro = document.createElement("p");
    intro.className = "slide__intro";
    intro.textContent = "Mine danskopgaver fra GF1. Vælg en opgave, eller bladr igennem det hele med pilene.";
    const grid = document.createElement("div");
    grid.className = "slide__grid";
    PROJECTS.dansk.forEach((folder, i) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "slide__tile";
      tile.style.setProperty("--i", i);
      const num = document.createElement("span");
      num.className = "slide__tile-num";
      num.textContent = String(i + 1).padStart(2, "0");
      const name = document.createElement("span");
      name.className = "slide__tile-name";
      name.textContent = folder.title;
      const types = document.createElement("span");
      types.className = "slide__tile-types";
      folder.items.forEach((item) => {
        const t = document.createElement("span");
        t.className = "tree-file__icon";
        t.dataset.type = itemType(item);
        t.innerHTML = FILE_TYPES[itemType(item)];
        types.appendChild(t);
      });
      tile.append(num, name, types);
      tile.addEventListener("click", () => goToSlide(folder.firstSlide));
      grid.appendChild(tile);
    });
    wrap.append(title, intro, grid);
    return wrap;
  }

  function renderSlide(slide) {
    const wrap = document.createElement("div");
    wrap.className = "slide";
    const card = renderItem(slide.item);
    card.classList.add("slide__card");
    // In a slide the PDF is big enough to read and scroll right where it is
    card.querySelectorAll(".drawer-item__pdf-overlay").forEach((overlay) => overlay.remove());
    const eyebrow = document.createElement("p");
    eyebrow.className = "slide__eyebrow";
    eyebrow.textContent =
      String(slide.folderIndex + 1).padStart(2, "0") + " · " + slide.folder.title +
      (slide.parts > 1 ? " (" + slide.part + "/" + slide.parts + ")" : "");
    (card.querySelector(".drawer-item__body") || card).prepend(eyebrow);
    wrap.appendChild(card);
    return wrap;
  }

  function showSlide(index, direction) {
    slideIndex = Math.max(0, Math.min(slides.length - 1, index));
    const slide = slides[slideIndex];
    const el = slide.overview ? renderOverview() : renderSlide(slide);
    el.classList.add(direction < 0 ? "slide--from-left" : "slide--from-right");
    slidesStage.replaceChildren(el);
    slidesCount.textContent = slideIndex + 1 + " / " + slides.length;
    slidesProgress.style.width = ((slideIndex + 1) / slides.length) * 100 + "%";
    slidesPrev.disabled = slideIndex === 0;
    slidesNext.disabled = slideIndex === slides.length - 1;
    const hash = SLIDES_HASH + (slideIndex ? "/" + (slideIndex + 1) : "");
    if (location.hash !== hash) {
      try {
        history.replaceState(history.state, "", hash);
      } catch (e) {}
    }
  }

  function goToSlide(index) {
    if (index === slideIndex || index < 0 || index >= slides.length) return;
    showSlide(index, index > slideIndex ? 1 : -1);
  }

  function slideFromHash(hash) {
    const match = /^#\/dansk\/slides(?:\/(\d+))?$/.exec(hash);
    return match ? Math.max(0, (parseInt(match[1], 10) || 1) - 1) : -1;
  }

  function startSlideshow() {
    try {
      history.pushState({ slides: true }, "", SLIDES_HASH);
    } catch (e) {}
    showSlideshow(0);
  }

  function showSlideshow(index) {
    closeDrawer();
    buildSlides();
    if (slideshow.hidden) {
      slideshow.hidden = false;
      document.body.classList.add("slides-open");
    }
    slideIndex = -1;
    showSlide(index, 1);
  }

  function hideSlideshow() {
    if (slideshow.hidden) return;
    slideshow.hidden = true;
    slidesStage.replaceChildren();
    document.body.classList.remove("slides-open");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function closeSlideshow() {
    if (history.state && history.state.slides) history.back();
    else {
      try {
        history.replaceState(null, "", location.pathname + location.search);
      } catch (e) {}
      hideSlideshow();
    }
  }

  slidesPrev.addEventListener("click", () => goToSlide(slideIndex - 1));
  slidesNext.addEventListener("click", () => goToSlide(slideIndex + 1));
  slideshow.querySelector("[data-slides-close]").addEventListener("click", closeSlideshow);
  slideshow.querySelector("[data-slides-fullscreen]").addEventListener("click", () => {
    // The whole page goes fullscreen, so the picture and PDF zoom still show on top
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  });

  // Arrow keys and swipes move between slides; this runs before the page's own Escape handling
  document.addEventListener(
    "keydown",
    (e) => {
      if (slideshow.hidden) return;
      if (lightbox.classList.contains("is-open") || pdfLightbox.classList.contains("is-open")) return;
      const keys = {
        ArrowRight: 1, PageDown: 1, " ": 1,
        ArrowLeft: -1, PageUp: -1,
      };
      if (e.key === "Escape") closeSlideshow();
      else if (e.key === "Home") goToSlide(0);
      else if (e.key === "End") goToSlide(slides.length - 1);
      else if (keys[e.key] && !(e.target.closest && e.target.closest("video, input"))) goToSlide(slideIndex + keys[e.key]);
      else if (e.key === "/") e.preventDefault();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );

  let touchX = null;
  slidesStage.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  slidesStage.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) goToSlide(slideIndex + (dx < 0 ? 1 : -1));
  });

  // Opened with a link to a subject (or refreshed on one): show it straight away
  syncWithAddress();
}
