/* module.js: controller for lesson pages.
   Reads window.CURRICULUM + the page's declared lessons to build the
   sidebar, scrollspy, reading-progress bar, completion + prev/next. */
(function () {
  "use strict";
  const C = window.CURRICULUM;
  const slug = document.body.dataset.module;
  if (!C || !slug) return;

  const idx = C.modules.findIndex((m) => m.slug === slug);
  const mod = C.modules[idx];
  const prev = C.modules[idx - 1] || null;
  const next = C.modules[idx + 1] || null;

  const PROGRESS_KEY = "as_progress_v1";
  const getProgress = () => { try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch (e) { return {}; } };
  const setDone = (s, v) => { const p = getProgress(); if (v) p[s] = true; else delete p[s]; localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)); };
  const progress = getProgress();

  /* ---- Sidebar: in-page TOC --------------------------------------- */
  const lessons = Array.from(document.querySelectorAll(".lesson[data-toc]"));
  const toc = document.getElementById("sideToc");
  if (toc) {
    toc.innerHTML = lessons
      .map((l) => `<li><a href="#${l.id}" data-target="${l.id}">${l.dataset.toc}</a></li>`)
      .join("");
  }

  /* ---- Sidebar: module nav ---------------------------------------- */
  const modnav = document.getElementById("sideMods");
  if (modnav) {
    modnav.innerHTML = C.modules
      .map((m) => `<li><a href="${m.slug}.html" class="${m.slug === slug ? "is-current" : ""} ${progress[m.slug] ? "is-done" : ""}">
        <span class="num">${String(m.n).padStart(2, "0")}</span><span class="title">${m.title}</span><span class="donemark" aria-hidden="true">✓</span></a></li>`)
      .join("");
  }

  /* ---- Mobile course-nav toggle ------------------------------------ */
  // The aside's toggle button drives the CSS (it's the sibling of
  // .side__modnav), but on mobile it's hidden and lives in the header
  // instead — a menu icon inserted into .nav__links — so it stays visible
  // while the page scrolls (the aside itself is static, not fixed).
  const courseToggle = document.getElementById("courseToggle");
  let navCourseToggle = null;
  if (courseToggle) {
    courseToggle.addEventListener("click", () => {
      const open = courseToggle.getAttribute("aria-expanded") === "true";
      courseToggle.setAttribute("aria-expanded", String(!open));
      if (navCourseToggle) navCourseToggle.setAttribute("aria-expanded", String(!open));
    });
  }
  const navLinks = document.querySelector(".nav__links");
  if (navLinks && courseToggle) {
    navCourseToggle = document.createElement("button");
    navCourseToggle.type = "button";
    navCourseToggle.className = "nav__coursetoggle";
    navCourseToggle.setAttribute("aria-label", "Course navigation");
    navCourseToggle.setAttribute("aria-expanded", "false");
    navCourseToggle.setAttribute("aria-controls", "sideMods");
    navCourseToggle.innerHTML = '<i data-lucide="menu" aria-hidden="true"></i>';
    navLinks.insertBefore(navCourseToggle, navLinks.querySelector(".nav__cta"));
    navCourseToggle.addEventListener("click", () => courseToggle.click());
    if (window.renderIcons) window.renderIcons();
  }

  /* ---- Scrollspy -------------------------------------------------- */
  const tocLinks = toc ? Array.from(toc.querySelectorAll("a")) : [];
  if (lessons.length && tocLinks.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            tocLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.target === en.target.id));
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );
    lessons.forEach((l) => spy.observe(l));
  }

  /* ---- Reading-progress bar --------------------------------------- */
  const bar = document.getElementById("progressFill");
  if (bar) {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? Math.min(1, h.scrollTop / max) : 0;
      bar.style.width = (p * 100).toFixed(1) + "%";
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  }

  /* ---- Completion ------------------------------------------------- */
  const box = document.getElementById("completeBox");
  const btn = document.getElementById("completeBtn");
  function renderComplete() {
    const done = !!getProgress()[slug];
    if (!box || !btn) return;
    box.classList.toggle("is-done", done);
    btn.textContent = done ? "Completed ✓" : "Mark module complete";
    btn.classList.toggle("btn--done", done);
    btn.disabled = done;
  }
  if (btn) {
    btn.addEventListener("click", () => { setDone(slug, true); renderComplete(); });
    renderComplete();
  }

  /* ---- Prev / next ------------------------------------------------ */
  const pager = document.getElementById("pager");
  if (pager) {
    const cell = (m, dir) => m
      ? `<a class="${dir}" href="${m.slug}.html"><span class="pager__dir">${dir === "prev" ? "← Previous" : "Next →"}</span><span class="pager__title">${m.title}</span></a>`
      : (dir === "prev"
          ? `<a class="prev" href="../index.html"><span class="pager__dir">← Back</span><span class="pager__title">Course home</span></a>`
          : `<a class="next" href="../index.html"><span class="pager__dir">Finish →</span><span class="pager__title">Back to course</span></a>`);
    pager.innerHTML = cell(prev, "prev") + cell(next, "next");
  }

  /* Fill in header facts if placeholders present */
  const mm = document.getElementById("factMin");
  if (mm && mod) mm.textContent = mod.minutes + " min read";
})();
