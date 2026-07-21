/* ============================================================
   7b. CONTEXT-WINDOW FILL + COMPACTION: <div class="ctxfill" data-ctxfill>
      Shows the named things that share one finite window
      (system prompt → user input → agent thinking → skills), each a
      different shade of orange, against a 256k ceiling. The meter
      accumulates one colored segment per context type, appending each
      new shade to the end of the last. Then the session balloons near
      the limit and compaction (grey) summarizes the old turns to free
      space, dropping the fill back. Click a section to jump; press
      the button to step through the arc one phase per click.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-ctxfill]").forEach((root) => {
    const blocks = Array.from(root.querySelectorAll(".ctxfill__block"));
    const meter = root.querySelector("[data-ctxfill-meter]");
    const costEl = root.querySelector("[data-ctxfill-cost]");
    const phaseEl = root.querySelector("[data-ctxfill-phase]");
    const body = root.querySelector(".ctxfill__body");
    const isHomePilot = !!root.closest(".home-pilot");
    if (!blocks.length || !meter || !body) return;

    // On lesson pages, the step button lives under whichever section it just
    // revealed. On the homepage teaser, it stays fixed as a clear stepper.
    const ctaWrap = document.createElement(isHomePilot ? "div" : "li");
    ctaWrap.className = isHomePilot ? "ctxfill__ctawrap ctxfill__ctawrap--fixed" : "ctxfill__ctawrap";
    const statusEl = isHomePilot ? document.createElement("span") : null;
    if (statusEl) {
      statusEl.className = "ctxfill__status";
      ctaWrap.appendChild(statusEl);
    }
    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "ctxfill__play";
    playBtn.textContent = "First: user input";
    ctaWrap.appendChild(playBtn);
    if (isHomePilot) {
      const hint = root.querySelector(".ctxfill__hint");
      root.insertBefore(ctaWrap, hint || null);
    } else {
      body.appendChild(ctaWrap);
    }
    const reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const MAX = 256;   // window ceiling, in thousands of tokens
    // one meter layer per context type; inc = tokens (k) it adds, in track order.
    // system prompt + skills are the standing setup, present from the start;
    // compaction (grey) summarizes user input + agent thinking when it fires —
    // those blocks stay visible but greyed out, they don't disappear.
    const LAYERS = [
      { key: "sys",    inc: 3,   shade: "#e9b79f" },
      { key: "skills", inc: 6,   shade: "#bf5a3c" },
      { key: "user",   inc: 1,   shade: "#dda17f" },
      { key: "think",  inc: 10,  shade: "#cc7a56" },
      { key: "work",   inc: 224, shade: "#a8432b" },   // turns of tool results balloon the window
      { key: "recap",  inc: 26,  shade: "#9a9aa0" },   // compaction summary (grey)
    ];
    // build the meter segments once, in track order
    const segEls = {};
    LAYERS.forEach((l) => {
      const seg = document.createElement("i");
      seg.className = "ctxfill__seg";
      seg.style.background = l.shade;
      meter.insertBefore(seg, meter.firstChild);   // keep limit/flash labels on top
      segEls[l.key] = seg;
    });

    const STEPS = [
      { blocks: [1, 4],          layers: ["sys", "skills"],                          used: 9,   phase: "system prompt + skills" },
      { blocks: [1, 4, 2],       layers: ["sys", "skills", "user"],                  used: 10,  phase: "user input" },
      { blocks: [1, 4, 2, 3],    layers: ["sys", "skills", "user", "think"],         used: 20,  phase: "agent thinking" },
      { blocks: [1, 4, 2, 3],    layers: ["sys", "skills", "user", "think", "work"], used: 244, phase: "…many turns later", near: true, balloon: true },
      { blocks: [1, 4, 5, 2, 3], layers: ["sys", "skills", "recap"],                 used: 35,  phase: "compaction", compacted: true, flash: true, greyed: [2, 3] },
    ];
    // which step introduces each block, so a click on that block jumps there
    const stepForBlock = { 1: 0, 4: 0, 2: 1, 3: 2, 5: 4 };

    let timers = [], step = -1;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const stepLabel = (i) => "Step " + (i + 1) + " of " + STEPS.length + ": " + (STEPS[i].phase || "continue");
    const syncHomeControls = () => {
      if (!isHomePilot) return;
      const current = step < 0 ? 0 : step;
      if (statusEl) statusEl.textContent = stepLabel(current);
      if (playBtn) {
        playBtn.classList.remove("is-playing");
        playBtn.textContent = current === 0
          ? "Begin walkthrough →"
          : current >= STEPS.length - 1
            ? "↺ Restart walkthrough"
            : "Next step →";
      }
    };
    const lessonButtonLabel = (i) => {
      if (i <= 0) return "First: user input";
      if (i >= STEPS.length - 1) return "Simulate interaction again";
      return "Next: " + (STEPS[i + 1].phase || "continue") + " →";
    };

    function apply(i) {
      const s = STEPS[i];
      blocks.forEach((b) => {
        const n = parseInt(b.dataset.block, 10);
        b.classList.toggle("is-shown", s.blocks.indexOf(n) !== -1);
        b.classList.toggle("is-greyed", !!(s.greyed && s.greyed.indexOf(n) !== -1));
      });
      // lay out the meter: each visible layer appends after the previous
      let acc = 0;
      LAYERS.forEach((l) => {
        const el = segEls[l.key];
        if (s.layers.indexOf(l.key) !== -1) {
          el.style.left = (acc / MAX * 100) + "%";
          el.style.width = (l.inc / MAX * 100) + "%";
          el.style.opacity = "1";
          acc += l.inc;
        } else {
          el.style.width = "0%";
          el.style.opacity = "0";
        }
      });
      if (costEl) costEl.textContent = s.used + "k / " + MAX + "k tokens";
      if (phaseEl) {
        phaseEl.textContent = s.phase || "";
        phaseEl.classList.toggle("is-shown", !!s.phase);
      }
      root.classList.toggle("is-near", !!s.near);
      root.classList.toggle("is-ballooning", !!s.balloon);
      root.classList.toggle("is-compacted", !!s.compacted);
      root.classList.toggle("is-compacting", !!s.flash);
      if (isHomePilot) return;
      // re-anchor the lesson-page button after the last block this step revealed
      const shown = blocks.filter((b) => b.classList.contains("is-shown"));
      const last = shown[shown.length - 1];
      if (last) last.insertAdjacentElement("afterend", ctaWrap);
    }

    function resetPlay(label) {
      clear();
      root.classList.remove("is-compacting");
      step = 0;
      if (playBtn) { playBtn.textContent = label || lessonButtonLabel(step); playBtn.classList.remove("is-playing"); }
    }

    // Advances one phase per click/keypress; the user drives the pace instead
    // of a timer, so each phase is read before the next one lands. After the
    // final phase, the next click restarts the interaction at user input.
    function advance() {
      clear();
      if (isHomePilot) {
        root.classList.remove("is-compacting");
        if (reduce) {
          step = STEPS.length - 1;
          apply(step);
          syncHomeControls();
          return;
        }
        step = step >= STEPS.length - 1 ? 0 : step + 1;
        apply(step);
        syncHomeControls();
        if (STEPS[step].flash) {
          timers.push(setTimeout(() => root.classList.remove("is-compacting"), 2000));
        }
        return;
      }
      if (reduce) {
        step = STEPS.length - 1;
        apply(step);
        if (playBtn) {
          playBtn.classList.remove("is-playing");
          playBtn.textContent = lessonButtonLabel(step);
        }
        return;
      }
      if (step >= STEPS.length - 1) step = 0;
      step += 1;
      apply(step);
      const atEnd = step === STEPS.length - 1;
      if (playBtn) {
        playBtn.classList.toggle("is-playing", !atEnd);
        playBtn.textContent = lessonButtonLabel(step);
      }
      if (STEPS[step].flash) {
        timers.push(setTimeout(() => root.classList.remove("is-compacting"), 2000));
      }
    }

    blocks.forEach((b) => {
      b.setAttribute("role", "button");
      b.setAttribute("tabindex", "0");
      const go = () => {
        resetPlay();
        step = stepForBlock[parseInt(b.dataset.block, 10)] || 0;
        apply(step);
        if (!isHomePilot && playBtn) playBtn.textContent = lessonButtonLabel(step);
        syncHomeControls();
      };
      b.addEventListener("click", go);
      b.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
      });
    });
    if (playBtn) playBtn.addEventListener("click", advance);

    root.classList.add("is-live");   // enhance: start with just the system prompt
    if (isHomePilot && reduce) {
      step = STEPS.length - 1;
      apply(step);
      syncHomeControls();
    } else if (isHomePilot) {
      step = 0;
      apply(step);
      syncHomeControls();
    } else {
      step = 0;
      apply(0);
      if (playBtn) playBtn.textContent = "First: user input";
    }
  });
})();
