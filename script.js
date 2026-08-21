document.getElementById("year").textContent = new Date().getFullYear();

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

if (drawer) {
  const tabs = drawer.querySelectorAll(".drawer__tab");
  const listView = drawer.querySelector('[data-view="list"]');
  const detailView = drawer.querySelector('[data-view="detail"]');
  const detailTitle = drawer.querySelector(".drawer__detail-title");
  const detailContent = drawer.querySelector(".drawer__detail-content");
  const backBtn = drawer.querySelector("[data-back]");
  let activePeriod = "gf1";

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
      btn.textContent = subject.title;
      btn.addEventListener("click", () => openSubject(period, subject));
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

  function openSubject(period, subject) {
    detailTitle.textContent = subject.title;
    detailContent.innerHTML = "";
    subject.items.forEach((item) => detailContent.appendChild(renderItem(item)));
    listView.hidden = true;
    detailView.hidden = false;
  }

  function showList() {
    detailView.hidden = true;
    listView.hidden = false;
  }

  function setActiveTab(period) {
    activePeriod = period;
    tabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.period === period));
    renderSubjectList(period);
    showList();
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setActiveTab(tab.dataset.period));
  });

  backBtn.addEventListener("click", showList);

  function openDrawer() {
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    setActiveTab("gf1");
  }

  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll("[data-open-drawer]").forEach((btn) => {
    btn.addEventListener("click", openDrawer);
  });

  drawer.querySelectorAll("[data-close-drawer]").forEach((el) => {
    el.addEventListener("click", closeDrawer);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) {
      closeDrawer();
    }
  });
}
