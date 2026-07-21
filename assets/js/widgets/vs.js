/* ============================================================
   6. WITH vs WITHOUT: <div class="vs" data-vs>
      two .vs__lane columns of .vs__step; a [data-vs-run] button
      plays them in sequence. [data-ctx-trigger] step reveals the
      Tier-2 context bar [data-ctx-load]. Reduced motion → instant.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-vs]").forEach((vs) => {
    const btn = vs.querySelector("[data-vs-run]");
    const steps = Array.from(vs.querySelectorAll(".vs__step"));
    const verdicts = Array.from(vs.querySelectorAll(".vs__verdict"));
    const ctxLoad = vs.querySelector("[data-ctx-load]");
    if (!btn || !steps.length) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    vs.classList.add("is-live");

    const byStep = (a, b) => (parseInt(a.dataset.step, 10) || 0) - (parseInt(b.dataset.step, 10) || 0);
    const noSteps = steps.filter((s) => s.closest(".vs__lane--no")).sort(byStep);
    const yesSteps = steps.filter((s) => s.closest(".vs__lane--yes")).sort(byStep);
    const noVerdict = vs.querySelector(".vs__verdict--no");
    const yesVerdict = vs.querySelector(".vs__verdict--yes");
    // Play the "without" lane fully, then the "with" lane, not in lockstep.
    const sequence = [...noSteps, noVerdict, ...yesSteps, yesVerdict].filter(Boolean);
    let timers = [];
    let playing = false;

    function reset() {
      timers.forEach(clearTimeout);
      timers = [];
      steps.forEach((s) => s.classList.remove("is-shown"));
      verdicts.forEach((v) => v.classList.remove("is-shown"));
      if (ctxLoad) ctxLoad.classList.remove("is-loaded");
    }

    function revealAll() {
      steps.forEach((s) => s.classList.add("is-shown"));
      verdicts.forEach((v) => v.classList.add("is-shown"));
      if (ctxLoad) ctxLoad.classList.add("is-loaded");
    }

    function play() {
      if (playing) return;
      reset();
      btn.textContent = "Running…";
      btn.classList.add("is-playing");
      if (reduce) { revealAll(); done(); return; }
      playing = true;
      const step = 1400;
      sequence.forEach((el, i) => {
        timers.push(setTimeout(() => {
          el.classList.add("is-shown");
          if (ctxLoad && el.hasAttribute && el.hasAttribute("data-ctx-trigger")) {
            timers.push(setTimeout(() => ctxLoad.classList.add("is-loaded"), 420));
          }
        }, (i + 1) * step));
      });
      timers.push(setTimeout(done, (sequence.length + 1) * step));
    }

    function done() {
      playing = false;
      btn.textContent = "↺ Run again";
      btn.classList.remove("is-playing");
    }

    btn.addEventListener("click", play);
  });
})();
