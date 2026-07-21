/* ============================================================
   8. MCP CALL TRACE: <div class="trace" data-trace>
      A single-lane sequenced reveal of one MCP round trip:
      request → tool choice → typed call → server acts →
      typed result → plain English. Steps are real text in the
      HTML (data-step gives order); JS just reveals them on an
      interval. The "server acts" step (data-trace-work) flips
      from spinner to check a beat after it appears.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-trace]").forEach((root) => {
    const btn = root.querySelector("[data-trace-run]");
    const steps = Array.from(root.querySelectorAll(".trace__step"));
    const work = root.querySelector("[data-trace-work]");
    if (!btn || !steps.length) return;
    const reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const byStep = (a, b) =>
      (parseInt(a.dataset.step, 10) || 0) - (parseInt(b.dataset.step, 10) || 0);
    const sequence = steps.slice().sort(byStep);

    let timers = [], playing = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    const reset = () => {
      clear();
      steps.forEach((s) => s.classList.remove("is-shown"));
      if (work) work.classList.remove("is-working", "is-done");
    };
    const revealAll = () => {
      steps.forEach((s) => s.classList.add("is-shown"));
      if (work) { work.classList.add("is-working", "is-done"); }
    };
    const done = () => {
      playing = false;
      btn.textContent = "↺ Trace again";
      btn.classList.remove("is-playing");
    };

    function play() {
      if (playing) return;
      reset();
      btn.textContent = "Tracing…";
      btn.classList.add("is-playing");
      if (reduce) { revealAll(); done(); return; }   // reduced motion → instant
      playing = true;
      const step = 2800;                              // ms between reveals, slow enough to read each step
      sequence.forEach((el, i) => {
        timers.push(setTimeout(() => {
          el.classList.add("is-shown");
          // the "server acts" step spins, then resolves to a check
          if (work && el.contains(work)) {
            work.classList.add("is-working");
            timers.push(setTimeout(() => work.classList.add("is-done"), step * 0.7));
          }
        }, (i + 1) * step));
      });
      timers.push(setTimeout(done, (sequence.length + 1) * step));
    }
    btn.addEventListener("click", play);
  });
})();
