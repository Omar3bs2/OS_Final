/* ==========================================================================
   OS Final Review — Interactive Features
   Search filter · Dark Mode · Studied Tracker (localStorage) · Mobile Drawer
   Show/Hide Answers · Reading Progress Bar · TOC Scroll Spy
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_THEME = "os_review_theme";
  const STORAGE_STUDIED = "os_review_studied_pages";
  const STORAGE_LANG = "os_review_lang";
  const TOTAL_PAGES = 14;

  const html = document.documentElement;
  const isEn = html.lang === "en";
  const currentSlug = document.body.dataset.pageSlug || "home";
  const pagesIndex = window.OS_PAGES || [];

  const I18N = isEn
    ? {
        lightLabel: "Switch to Light Mode",
        darkLabel: "Switch to Dark Mode",
        lightTitle: "Light Mode",
        darkTitle: "Dark Mode",
        headerProgress: (c) => `${c} / ${TOTAL_PAGES} studied`,
        sidebarProgress: (c, p) => `${c} of ${TOTAL_PAGES} (${p}%)`,
        studiedDone: "Studied ✓",
        studiedMark: "Mark as Studied",
        searchEmpty: "No matching page found.",
        hideAnswer: "Hide Answer",
        showAnswer: "Show Answer",
      }
    : {
        lightLabel: "التبديل للوضع النهاري",
        darkLabel: "التبديل للوضع الليلي",
        lightTitle: "الوضع النهاري",
        darkTitle: "الوضع الليلي",
        headerProgress: (c) => `${c} / ${TOTAL_PAGES} تمت مذاكرتها`,
        sidebarProgress: (c, p) => `${c} من ${TOTAL_PAGES} (${p}%)`,
        studiedDone: "تمت المذاكرة ✓",
        studiedMark: "تم المذاكرة",
        searchEmpty: "مفيش صفحة مطابقة للبحث ده.",
        hideAnswer: "اخفي الإجابة",
        showAnswer: "اعرض الإجابة",
      };

  // Persist language choice when user clicks the AR/EN button
  const langBtn = document.getElementById("lang-toggle");
  if (langBtn) {
    langBtn.addEventListener("click", () => {
      localStorage.setItem(STORAGE_LANG, isEn ? "ar" : "en");
    });
  }

  /* ---------- 1. Dark Mode ---------- */
  function applyTheme(theme) {
    html.setAttribute("data-theme", theme);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? I18N.lightLabel : I18N.darkLabel);
      btn.setAttribute("title", isDark ? I18N.lightTitle : I18N.darkTitle);
      const sun = btn.querySelector(".icon-sun");
      const moon = btn.querySelector(".icon-moon");
      if (sun && moon) {
        sun.style.display = isDark ? "block" : "none";
        moon.style.display = isDark ? "none" : "block";
      }
    }
  }

  const savedTheme = localStorage.getItem(STORAGE_THEME);
  applyTheme(savedTheme === "dark" ? "dark" : "light");

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem(STORAGE_THEME, next);
      applyTheme(next);
    });
  }

  /* ---------- 2. Studied Progress (localStorage) ---------- */
  function getStudiedSet() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_STUDIED) || "[]");
      return new Set(Array.isArray(raw) ? raw : []);
    } catch {
      return new Set();
    }
  }

  function saveStudiedSet(set) {
    localStorage.setItem(STORAGE_STUDIED, JSON.stringify(Array.from(set)));
  }

  function syncStudiedUI() {
    const studied = getStudiedSet();
    const count = studied.size;
    const pct = Math.round((count / TOTAL_PAGES) * 100);

    // Sidebar links
    document.querySelectorAll(".nav-link[data-slug]").forEach((el) => {
      const isDone = studied.has(el.dataset.slug);
      el.classList.toggle("is-studied", isDone);
    });

    // Home page lecture cards
    document.querySelectorAll(".page-card[data-slug]").forEach((el) => {
      el.classList.toggle("is-studied", studied.has(el.dataset.slug));
    });

    // Header pill & sidebar bar
    const pillText = document.getElementById("header-progress-text");
    if (pillText) pillText.textContent = I18N.headerProgress(count);

    const sideText = document.getElementById("sidebar-progress-text");
    if (sideText) sideText.textContent = I18N.sidebarProgress(count, pct);

    const sideFill = document.getElementById("sidebar-progress-fill");
    if (sideFill) sideFill.style.width = `${pct}%`;

    // Page studied button
    const studiedBtn = document.getElementById("studied-toggle-btn");
    if (studiedBtn) {
      const isDone = studied.has(currentSlug);
      studiedBtn.classList.toggle("active", isDone);
      studiedBtn.setAttribute("aria-pressed", String(isDone));
      const label = studiedBtn.querySelector(".studied-btn-label");
      if (label) {
        label.textContent = isDone ? I18N.studiedDone : I18N.studiedMark;
      }
    }
  }

  const studiedBtn = document.getElementById("studied-toggle-btn");
  if (studiedBtn) {
    studiedBtn.addEventListener("click", () => {
      const studied = getStudiedSet();
      if (studied.has(currentSlug)) {
        studied.delete(currentSlug);
      } else {
        studied.add(currentSlug);
      }
      saveStudiedSet(studied);
      syncStudiedUI();
    });
  }
  syncStudiedUI();

  /* ---------- 3. Mobile Drawer ---------- */
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  const menuBtn = document.getElementById("menu-toggle");

  function setDrawer(open) {
    if (!sidebar || !backdrop) return;
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      setDrawer(!sidebar.classList.contains("open"));
    });
  }
  if (backdrop) {
    backdrop.addEventListener("click", () => setDrawer(false));
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setDrawer(false);
      closeSearchResults();
    }
  });

  /* ---------- 4. Header Page Search Filter ---------- */
  const searchInput = document.getElementById("page-search");
  const searchResults = document.getElementById("search-results");

  function normalizeAr(str) {
    return (str || "")
      .toLowerCase()
      .replace(/[\u064B-\u0652]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي");
  }

  function closeSearchResults() {
    if (searchResults) searchResults.classList.remove("open");
  }

  function runSearch(query) {
    const q = normalizeAr(query.trim());

    // Filter sidebar links in real time
    document.querySelectorAll(".nav-link[data-title]").forEach((link) => {
      const title = normalizeAr(link.dataset.title || "");
      const keywords = normalizeAr(link.dataset.keywords || "");
      const match = !q || title.includes(q) || keywords.includes(q);
      link.classList.toggle("hidden-by-filter", !match);
    });

    if (!searchResults) return;
    if (!q) {
      searchResults.innerHTML = "";
      searchResults.classList.remove("open");
      return;
    }

    const hits = pagesIndex.filter((item) => {
      return (
        normalizeAr(item.title).includes(q) ||
        normalizeAr(item.navTitle).includes(q) ||
        normalizeAr(item.keywords || "").includes(q)
      );
    });

    if (hits.length === 0) {
      searchResults.innerHTML = `<div class="search-empty">${I18N.searchEmpty}</div>`;
    } else {
      const prefix = document.body.dataset.langPrefix || document.body.dataset.rootPrefix || "./";
      searchResults.innerHTML = hits
        .map((item) => {
          const href = item.slug === "home" ? `${prefix}index.html` : `${prefix}${item.slug}/index.html`;
          return `<a class="search-result-item" href="${href}">
            <span class="nav-dot" style="background:${item.dot}"></span>
            <span>${item.navTitle}</span>
          </a>`;
        })
        .join("");
    }
    searchResults.classList.add("open");
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => runSearch(e.target.value));
    searchInput.addEventListener("focus", (e) => {
      if (e.target.value.trim()) runSearch(e.target.value);
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) closeSearchResults();
    });
  }

  /* ---------- 5. Question Answer Show/Hide Toggles ---------- */
  function setAnswerOpen(card, open) {
    const box = card.querySelector(".q-answer-box");
    const btn = card.querySelector(".q-toggle-btn");
    if (!box || !btn) return;
    box.classList.toggle("visible", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? I18N.hideAnswer : I18N.showAnswer;
  }

  document.querySelectorAll(".q-card").forEach((card) => {
    const btn = card.querySelector(".q-toggle-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        const box = card.querySelector(".q-answer-box");
        const isOpen = box ? box.classList.contains("visible") : false;
        setAnswerOpen(card, !isOpen);
      });
    }
  });

  const showAllBtn = document.getElementById("show-all-answers");
  const hideAllBtn = document.getElementById("hide-all-answers");
  if (showAllBtn) {
    showAllBtn.addEventListener("click", () => {
      document.querySelectorAll(".q-card").forEach((c) => setAnswerOpen(c, true));
    });
  }
  if (hideAllBtn) {
    hideAllBtn.addEventListener("click", () => {
      document.querySelectorAll(".q-card").forEach((c) => setAnswerOpen(c, false));
    });
  }

  /* ---------- 6. Reading Progress Bar & TOC Scroll Spy ---------- */
  const progressBar = document.getElementById("reading-progress");
  const tocLinks = Array.from(document.querySelectorAll(".toc-link[href^='#']"));
  const sectionEls = tocLinks
    .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
    .filter(Boolean);

  function updateScrollUI() {
    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
      progressBar.style.width = `${pct.toFixed(1)}%`;
    }

    if (sectionEls.length > 0) {
      let activeId = sectionEls[0].id;
      const offset = 130;
      for (const sec of sectionEls) {
        if (sec.getBoundingClientRect().top <= offset) {
          activeId = sec.id;
        }
      }
      tocLinks.forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === `#${activeId}`);
      });
    }
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();
})();
