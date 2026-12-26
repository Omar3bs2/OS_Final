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

  /* ---------- 7. Shuffled 140-MCQ Interactive Exam Mode ---------- */
  const quizData = window.FINAL_SHEET_MCQS;
  const quizListEl = document.getElementById("quiz-list");
  if (Array.isArray(quizData) && quizData.length > 0 && quizListEl) {
    const tabShuffled = document.getElementById("tab-shuffled");
    const tabGrouped = document.getElementById("tab-grouped");
    const examPane = document.getElementById("quiz-exam-pane");
    const groupedPane = document.getElementById("grouped-mcqs-wrapper");
    const reshuffleBtn = document.getElementById("quiz-reshuffle-btn");
    const restartBtn = document.getElementById("quiz-restart-btn");
    const revealAllBtn = document.getElementById("quiz-reveal-all-btn");
    const shuffleOptsChk = document.getElementById("quiz-shuffle-options");
    const countChips = Array.from(document.querySelectorAll(".quiz-chip[data-count]"));
    const completeBanner = document.getElementById("quiz-complete-banner");
    const completeText = document.getElementById("quiz-complete-text");

    const statOk = document.getElementById("qstat-correct");
    const statBad = document.getElementById("qstat-wrong");
    const statLeft = document.getElementById("qstat-left");
    const statPct = document.getElementById("qstat-pct");
    const scoreFill = document.getElementById("quiz-score-fill");

    const LETTERS = ["A", "B", "C", "D"];
    let selectedCount = 140;
    let activeDeck = [];
    let okCount = 0;
    let badCount = 0;

    function shuffleArr(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function updateStats() {
      const total = activeDeck.length;
      const answered = okCount + badCount;
      const left = Math.max(0, total - answered);
      const pct = answered > 0 ? Math.round((okCount / answered) * 100) : null;
      if (statOk) statOk.textContent = String(okCount);
      if (statBad) statBad.textContent = String(badCount);
      if (statLeft) statLeft.textContent = String(left);
      if (statPct) statPct.textContent = pct === null ? "—" : `${pct}%`;
      if (scoreFill) scoreFill.style.width = total > 0 ? `${Math.round((answered / total) * 100)}%` : "0%";

      if (completeBanner && completeText) {
        if (total > 0 && left === 0) {
          const finalPct = Math.round((okCount / total) * 100);
          completeText.textContent = isEn
            ? `Done! Your score: ${okCount} / ${total} (${finalPct}%)`
            : `خلصت الاختبار! نتيجتك: ${okCount} من ${total} (${finalPct}%)`;
          completeBanner.hidden = false;
        } else {
          completeBanner.hidden = true;
        }
      }
    }

    function revealCard(card, qItem, chosenIdx) {
      if (card.dataset.locked === "1") return;
      card.dataset.locked = "1";
      const btns = Array.from(card.querySelectorAll(".quiz-opt-btn"));
      btns.forEach((b) => {
        b.disabled = true;
        const idx = Number(b.dataset.idx);
        if (idx === qItem.displayCorrect) {
          b.classList.add("is-correct");
        } else if (chosenIdx !== null && idx === chosenIdx) {
          b.classList.add("is-wrong");
        }
      });

      const ansBox = card.querySelector(".q-answer-box");
      const peekBtn = card.querySelector(".q-toggle-btn");
      if (peekBtn) peekBtn.style.display = "none";

      const src = qItem.section ? `${qItem.lecture} · ${qItem.section}` : qItem.lecture;
      const ansLetter = LETTERS[qItem.displayCorrect];
      const statusHtml =
        chosenIdx === null
          ? `<strong>Answer: ${ansLetter}</strong>`
          : chosenIdx === qItem.displayCorrect
          ? `<strong>${isEn ? "Correct ✓" : "صح ✓"} — Answer: ${ansLetter}</strong>`
          : `<strong style="color:var(--danger)">${isEn ? "Wrong ✗" : "غلط ✗"} — ${isEn ? "Correct Answer" : "الإجابة الصح"}: ${ansLetter}</strong>`;

      if (ansBox) {
        const expDir = isEn ? "ltr" : "rtl";
        const expAlign = isEn ? "left" : "right";
        const expLbl = isEn ? "Explanation:" : "التفسير:";
        const expHtml = qItem.explanation
          ? `<div class="q-explanation" dir="${expDir}" style="text-align:${expAlign}"><strong>${expLbl}</strong> ${escapeHtml(qItem.explanation)}</div>`
          : "";
        ansBox.innerHTML = `<div class="q-answer-head">${statusHtml} <span class="quiz-card-meta">${escapeHtml(src)} (#${escapeHtml(qItem.origLabel)})</span></div>${expHtml}`;
        ansBox.classList.add("visible");
      }

      if (chosenIdx !== null) {
        if (chosenIdx === qItem.displayCorrect) okCount += 1;
        else badCount += 1;
        updateStats();
      }
    }

    function buildQuiz() {
      okCount = 0;
      badCount = 0;
      const shuffleOpts = shuffleOptsChk ? shuffleOptsChk.checked : true;
      const pool = shuffleArr(quizData).slice(0, Math.min(selectedCount, quizData.length));

      activeDeck = pool.map((q) => {
        const order = shuffleOpts ? shuffleArr([0, 1, 2, 3]) : [0, 1, 2, 3];
        const displayOptions = order.map((oIdx) => q.options[oIdx]);
        const displayCorrect = order.indexOf(q.correct);
        return Object.assign({}, q, { displayOptions, displayCorrect });
      });

      quizListEl.innerHTML = activeDeck
        .map((item, i) => {
          const optsHtml = item.displayOptions
            .map(
              (opt, idx) =>
                `<button type="button" class="quiz-opt-btn" data-idx="${idx}"><span class="q-choice-label">${LETTERS[idx]})</span><span>${escapeHtml(opt)}</span></button>`
            )
            .join("");
          return `<li class="q-card" dir="ltr" style="text-align:left" data-qpos="${i}">
            <div class="q-head"><span class="q-num">${i + 1}</span><div class="q-text">${escapeHtml(item.q)}</div></div>
            <div class="q-choices">${optsHtml}</div>
            <div class="q-answer-row">
              <button type="button" class="q-toggle-btn">${I18N.showAnswer}</button>
              <div class="q-answer-box"></div>
            </div>
          </li>`;
        })
        .join("");

      quizListEl.querySelectorAll(".q-card").forEach((card) => {
        const pos = Number(card.dataset.qpos);
        const qItem = activeDeck[pos];
        card.querySelectorAll(".quiz-opt-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            revealCard(card, qItem, Number(btn.dataset.idx));
          });
        });
        const peekBtn = card.querySelector(".q-toggle-btn");
        if (peekBtn) {
          peekBtn.addEventListener("click", () => revealCard(card, qItem, null));
        }
      });

      updateStats();
    }

    function setTab(mode) {
      const isExam = mode === "exam";
      if (tabShuffled) {
        tabShuffled.classList.toggle("active", isExam);
        tabShuffled.setAttribute("aria-selected", String(isExam));
      }
      if (tabGrouped) {
        tabGrouped.classList.toggle("active", !isExam);
        tabGrouped.setAttribute("aria-selected", String(!isExam));
      }
      if (examPane) examPane.hidden = !isExam;
      if (groupedPane) groupedPane.hidden = isExam;
    }

    if (tabShuffled) tabShuffled.addEventListener("click", () => setTab("exam"));
    if (tabGrouped) tabGrouped.addEventListener("click", () => setTab("grouped"));

    // If user clicks a grouped MCQ TOC link (sec-3..sec-9), auto-switch to grouped tab
    document.querySelectorAll('.toc-link[href^="#sec-"]').forEach((a) => {
      const num = parseInt(a.getAttribute("href").replace("#sec-", ""), 10);
      if (num >= 3) {
        a.addEventListener("click", () => setTab("grouped"));
      } else if (a.getAttribute("href") === "#sec-quiz") {
        a.addEventListener("click", () => setTab("exam"));
      }
    });

    countChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        countChips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        selectedCount = Number(chip.dataset.count) || 140;
        buildQuiz();
      });
    });

    if (shuffleOptsChk) shuffleOptsChk.addEventListener("change", buildQuiz);
    if (reshuffleBtn) reshuffleBtn.addEventListener("click", buildQuiz);
    if (restartBtn) {
      restartBtn.addEventListener("click", () => {
        buildQuiz();
        document.getElementById("sec-quiz")?.scrollIntoView({ behavior: "smooth" });
      });
    }
    if (revealAllBtn) {
      revealAllBtn.addEventListener("click", () => {
        quizListEl.querySelectorAll(".q-card").forEach((card) => {
          const pos = Number(card.dataset.qpos);
          revealCard(card, activeDeck[pos], null);
        });
      });
    }

    // Start immediately shuffled like a real exam!
    buildQuiz();
  }
})();
