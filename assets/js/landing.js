/* landing.js: GSAP-driven scroll choreography for the landing page.
   Everything is gated behind reduced-motion: if the user prefers reduced
   motion (or GSAP failed to load), the page is fully readable and static. */
(function () {
  "use strict";
  const REDUCED = window.__REDUCED_MOTION__;

  if (REDUCED || !window.gsap || !window.ScrollTrigger) {
    // Static fallback: reveal the idea steps so nothing is stuck at low opacity.
    document.querySelectorAll(".idea__step").forEach((s) => s.classList.add("is-active"));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  const idea = document.querySelector(".idea");
  if (idea) idea.classList.add("js-on");

  /* ---- Hero entrance ---------------------------------------------- */
  const heroTargets = [".hero__eyebrow", ".hero__title", ".hero__lead", ".hero__cta > *", ".hero__meta"];
  const heroTL = gsap.timeline({
    defaults: { ease: "power3.out" },
    // Guarantee a visible end state: strip inline props at the end so
    // elements fall back to their natural (visible) CSS, regardless of any
    // stagger/immediateRender quirks.
    onComplete: () => gsap.set(heroTargets, { clearProps: "opacity,transform" }),
  });
  heroTL
    .from(".hero__eyebrow", { y: 16, opacity: 0, duration: 0.6 })
    .from(".hero__title", { y: 26, opacity: 0, duration: 0.9 }, "-=0.35")
    .from(".hero__lead", { y: 20, opacity: 0, duration: 0.8 }, "-=0.55")
    .from(".hero__cta > *", { y: 16, opacity: 0, duration: 0.6, stagger: 0.08 }, "-=0.45")
    .from(".hero__meta", { opacity: 0, duration: 0.6 }, "-=0.3");
  // Absolute safety net independent of the RAF ticker.
  setTimeout(() => gsap.set(heroTargets, { clearProps: "opacity,transform" }), 2600);

  /* ---- The idea: pinned scrollytelling ---------------------------- */
  const sticky = document.querySelector(".idea__sticky");
  const steps = gsap.utils.toArray(".idea__step");
  const win = document.getElementById("winBody")?.closest(".win");
  const caption = document.getElementById("winCaption");
  const captions = [
    "everything, all at once",
    "most of it may never be used",
    "load only what earns its place",
  ];

  if (sticky && steps.length && win && window.innerWidth > 860) {
    // Mark the "kept" tokens for the disciplined final stage
    win.querySelectorAll(".tok--load").forEach((t, i) => { if (i === 0) t.classList.add("keep"); });

    function setStep(i) {
      steps.forEach((s, si) => s.classList.toggle("is-active", si === i));
      win.dataset.stage = String(i);
      if (caption) caption.textContent = captions[i];
    }
    setStep(0);

    ScrollTrigger.create({
      trigger: ".idea",
      start: "top top",
      end: "+=220%",
      pin: sticky,
      scrub: 0.6,
      snap: { snapTo: [0, 0.5, 1], duration: 0.25, ease: "power1.inOut" },
      onUpdate: (self) => {
        const p = self.progress;
        const i = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
        setStep(i);
      },
    });
  } else {
    steps.forEach((s) => s.classList.add("is-active"));
  }

  /* Primitive cards + other .reveal elements are handled by the
     IntersectionObserver in core.js (with CSS stagger via data-d), so we
     don't double-animate them here. */

  /* ---- Gentle parallax on the hero gradient text ------------------ */
  gsap.to(".hero__grad", {
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    yPercent: 18, opacity: 0.85, ease: "none",
  });

  /* Recalculate once fonts/layout settle */
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
