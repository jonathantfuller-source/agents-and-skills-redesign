/* ============================================================
   15. SCRIPTED TERMINAL: <div class="term" data-term>
         <div class="term__bar">… <button data-term-run></button></div>
         <pre class="term__body">
           <span class="term__line term__line--cmd" data-cmd>
             <span class="term__prompt">$</span>
             <span class="term__typed" data-term-typed>the command</span></span>
           <span class="term__line term__line--out">canned output line</span>
         </pre>
       Not a real shell: a deterministic playback. Command lines (data-cmd)
       type out char by char; every other line reveals wholesale. All text is
       real in the HTML, so with JS off the full transcript reads normally.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-term]").forEach((term) => {
    const btn = term.querySelector("[data-term-run]");
    const lines = Array.from(term.querySelectorAll(".term__line"));
    if (!lines.length) return;
    const reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Capture each command's full text, then let CSS/JS drive the reveal.
    const typed = new Map();
    lines.forEach((line) => {
      const t = line.querySelector("[data-term-typed]");
      if (t) typed.set(line, t.textContent);
    });
    term.classList.add("is-armed"); // JS present → enable the hidden/typed state

    let timers = [], playing = false;

    const reset = () => {
      timers.forEach(clearTimeout); timers = [];
      lines.forEach((line) => line.classList.remove("is-shown", "is-typing"));
      typed.forEach((txt, line) => {
        const t = line.querySelector("[data-term-typed]");
        if (t) t.textContent = "";
      });
    };
    const revealAll = () => {
      lines.forEach((line) => line.classList.add("is-shown"));
      typed.forEach((txt, line) => {
        const t = line.querySelector("[data-term-typed]");
        if (t) t.textContent = txt;
      });
    };
    const done = () => {
      playing = false;
      btn.textContent = "↺ Run again";
      btn.classList.remove("is-playing");
    };

    function play() {
      if (playing) return;
      reset();
      btn.textContent = "Running…";
      btn.classList.add("is-playing");
      if (reduce) { revealAll(); done(); return; } // reduced motion → full transcript
      playing = true;

      const CHAR = 42;      // ms per typed character
      const AFTER_CMD = 520; // pause after a command finishes (the "enter")
      const OUT_GAP = 420;   // ms between output lines
      let t = 320;

      lines.forEach((line) => {
        const t2 = line.querySelector("[data-term-typed]");
        if (line.hasAttribute("data-cmd") && t2) {
          const txt = typed.get(line) || "";
          const start = t;
          timers.push(setTimeout(() => line.classList.add("is-shown", "is-typing"), start));
          for (let i = 0; i < txt.length; i++) {
            timers.push(setTimeout(() => { t2.textContent = txt.slice(0, i + 1); },
              start + (i + 1) * CHAR));
          }
          timers.push(setTimeout(() => line.classList.remove("is-typing"),
            start + txt.length * CHAR));
          t = start + txt.length * CHAR + AFTER_CMD;
        } else {
          timers.push(setTimeout(() => line.classList.add("is-shown"), t));
          t += OUT_GAP;
        }
      });
      timers.push(setTimeout(done, t + 200));
    }

    if (btn) btn.addEventListener("click", play);
  });
})();
