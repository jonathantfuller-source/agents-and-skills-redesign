/* ============================================================
   7. CONTEXT-WINDOW TIERS: <div class="ctxwin" data-ctxwin>
      Shows what enters the context window at each of the three
      progressive-disclosure tiers (metadata → body → bundled file),
      with a token-cost meter that grows as tiers load. Click a tier
      to jump, or press play to load them in sequence. Cumulative:
      tier N reveals every group up to and including N.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-ctxwin]").forEach((root) => {
    const tiers = Array.from(root.querySelectorAll(".ctxwin__tier"));
    const groups = Array.from(root.querySelectorAll(".ctxwin__grp"));
    const costEl = root.querySelector("[data-ctxwin-cost]");
    const segs = Array.from(root.querySelectorAll(".ctxwin__seg"));
    const playBtn = root.querySelector("[data-ctxwin-play]");
    if (!tiers.length || !groups.length) return;
    const reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let timers = [], playing = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    function setTier(n) {
      tiers.forEach((t) => {
        const k = parseInt(t.dataset.tier, 10);
        t.classList.toggle("is-active", k <= n);
        t.setAttribute("aria-pressed", k === n ? "true" : "false");
      });
      groups.forEach((g) =>
        g.classList.toggle("is-shown", parseInt(g.dataset.grp, 10) <= n));
      segs.forEach((s) =>
        s.classList.toggle("is-shown", parseInt(s.dataset.seg, 10) <= n));
      const active = tiers.find((t) => parseInt(t.dataset.tier, 10) === n);
      if (active && costEl) costEl.textContent = active.dataset.cost || "";
    }

    function resetPlay(label) {
      clear();
      playing = false;
      if (playBtn) {
        playBtn.textContent = label;
        playBtn.classList.remove("is-playing");
      }
    }

    function play() {
      if (playing) return;
      clear();
      if (reduce) { setTier(3); return; }   // reduced motion → final state
      playing = true;
      if (playBtn) { playBtn.textContent = "Loading…"; playBtn.classList.add("is-playing"); }
      setTier(1);
      const step = 1300;
      [2, 3].forEach((n, i) => {
        timers.push(setTimeout(() => setTier(n), (i + 1) * step));
      });
      timers.push(setTimeout(() => resetPlay("↺ Play again"), 3 * step));
    }

    tiers.forEach((t) => {
      t.setAttribute("role", "button");
      t.setAttribute("tabindex", "0");
      const go = () => { resetPlay("▶ Load tier by tier"); setTier(parseInt(t.dataset.tier, 10)); };
      t.addEventListener("click", go);
      t.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
      });
    });
    if (playBtn) playBtn.addEventListener("click", play);

    root.classList.add("is-live");   // enhance: collapse to tier 1
    setTier(1);
  });
})();
