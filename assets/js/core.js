/* =====================================================================
   core.js: shared across every page.
   - Smooth scroll (Lenis) synced with GSAP ScrollTrigger
   - IntersectionObserver reveals (works even if GSAP is absent)
   - Sticky-nav shadow
   All motion respects prefers-reduced-motion.
   ===================================================================== */
(function () {
  "use strict";
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.__REDUCED_MOTION__ = REDUCED;

  /* ---- Smooth scroll ---------------------------------------------- */
  let lenis = null;
  if (!REDUCED && window.Lenis) {
    lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo-out
      smoothWheel: true,
    });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if (window.gsap && window.ScrollTrigger) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    window.__lenis = lenis;
  }

  /* Anchor links routed through Lenis for smooth in-page nav */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -70 });
    else target.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
  });

  /* ---- Reveal on scroll ------------------------------------------- */
  const reveals = document.querySelectorAll(".reveal");
  if (REDUCED || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  }

  /* ---- Nav shadow on scroll --------------------------------------- */
  const nav = document.querySelector(".nav");
  if (nav) {
    const onScroll = () =>
      nav.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---- Lucide icons ----------------------------------------------- */
  // Render every <i data-lucide="…"> placeholder into an SVG. core.js runs
  // after course.js/module.js, so dynamically-built markup (course grid,
  // nav) is already in the DOM. Widgets that inject icons on interaction
  // re-run this via window.renderIcons().
  window.renderIcons = () => { if (window.lucide) window.lucide.createIcons(); };
  window.renderIcons();
})();
