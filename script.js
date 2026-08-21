document.getElementById("year").textContent = new Date().getFullYear();

function startMatrixRain(canvas) {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const chars = "01{}<>/;=+[]#$%&*".split("");
  const fontSize = 15;
  let drops = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const columns = Math.floor(canvas.width / fontSize);
    drops = new Array(columns).fill(0).map(() => Math.floor(Math.random() * -50));
  }

  resize();
  window.addEventListener("resize", resize);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  function draw() {
    ctx.fillStyle = "rgba(10, 14, 20, 0.2)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = fontSize + "px monospace";

    for (let i = 0; i < drops.length; i++) {
      const char = chars[Math.floor(Math.random() * chars.length)];
      const x = i * fontSize;
      const y = drops[i] * fontSize;
      ctx.fillStyle = Math.random() > 0.97 ? "rgba(230, 245, 240, 0.6)" : "rgba(77, 214, 196, 0.22)";
      ctx.fillText(char, x, y);

      if (y > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }
  }

  setInterval(draw, 70);
}

document.querySelectorAll(".bg-decor__matrix").forEach(startMatrixRain);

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
      items: [],
    },
    {
      id: "danmark-foer-nu",
      title: "Danmark før og nu + praktikplads",
      items: [
        {
          title: "Artikel om filmen Kongelig affære",
          image: "images/projects/kongelig-affaere.jpg",
        },
      ],
    },
  ],
  gf2: [],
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
  let activePeriod = "gf1";
  let activeSubjectId = null;

  function renderSubjectList(period) {
    const subjects = PROJECTS[period] || [];
    listView.innerHTML = "";

    if (!subjects.length) {
      const empty = document.createElement("li");
      empty.className = "drawer__empty";
      empty.textContent = "Intet tilføjet endnu i " + period.toUpperCase() + ".";
      listView.appendChild(empty);
      return;
    }

    subjects.forEach((subject) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "drawer__subject-btn";
      if (subject.id === activeSubjectId) {
        btn.classList.add("is-current");
      }

      const icon = document.createElement("span");
      icon.className = "drawer__subject-icon";
      icon.innerHTML = SUBJECT_ICON;
      btn.appendChild(icon);

      const text = document.createElement("span");
      text.className = "drawer__subject-text";
      text.textContent = subject.title;
      btn.appendChild(text);

      btn.addEventListener("click", () => openSubjectPage(period, subject));
      li.appendChild(btn);
      listView.appendChild(li);
    });
  }

  function renderItem(item) {
    const card = document.createElement("div");
    card.className = "drawer-item";

    const heading = document.createElement("h4");
    heading.textContent = item.title;
    card.appendChild(heading);

    if (item.image) {
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.title;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        img.replaceWith(buildPlaceholder());
      });
      card.appendChild(img);
    } else {
      card.appendChild(buildPlaceholder());
    }

    return card;
  }

  function buildPlaceholder() {
    const div = document.createElement("div");
    div.className = "drawer-item__placeholder";
    div.innerHTML = PLACEHOLDER_ICON + "<span>Billedet er endnu ikke lagt op</span>";
    return div;
  }

  function setActiveTab(period) {
    activePeriod = period;
    tabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.period === period));
    renderSubjectList(period);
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

  function openSubjectPage(period, subject) {
    closeDrawer();
    activePeriod = period;
    activeSubjectId = subject.id;
    subjectPeriodLabel.textContent = period.toUpperCase();
    subjectTitle.textContent = subject.title;
    subjectContent.innerHTML = "";
    if (subject.items.length) {
      subject.items.forEach((item) => subjectContent.appendChild(renderItem(item)));
    } else {
      const empty = document.createElement("p");
      empty.className = "subject-page__empty";
      empty.textContent = "Der er ikke tilføjet indhold her endnu.";
      subjectContent.appendChild(empty);
    }
    subjectPage.hidden = false;
    window.scrollTo(0, 0);
  }

  function closeSubjectPage() {
    subjectPage.hidden = true;
  }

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
    if (e.key !== "Escape") return;
    if (drawer.classList.contains("is-open")) {
      closeDrawer();
    } else if (!subjectPage.hidden) {
      closeSubjectPage();
    }
  });

  function playDiceSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const ticks = 5;
      for (let i = 0; i < ticks; i++) {
        const t = now + i * 0.09 + Math.random() * 0.02;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = 300 + Math.random() * 500;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.07);
      }
      setTimeout(() => ctx.close(), (ticks * 0.09 + 0.3) * 1000);
    } catch (e) {
      // Web Audio not available — fail silently
    }
  }

  const randomBtn = drawer.querySelector("#randomBtn");
  const randomDice = randomBtn.querySelector(".drawer__random-dice");

  randomBtn.addEventListener("click", () => {
    const allSubjects = [];
    Object.keys(PROJECTS).forEach((period) => {
      PROJECTS[period].forEach((subject) => {
        allSubjects.push({ period, subject });
      });
    });
    if (!allSubjects.length) return;

    randomDice.classList.remove("is-rolling");
    void randomDice.offsetWidth;
    randomDice.classList.add("is-rolling");
    playDiceSound();

    const pick = allSubjects[Math.floor(Math.random() * allSubjects.length)];

    setTimeout(() => {
      openSubjectPage(pick.period, pick.subject);
    }, 650);
  });
}
