/* ============================================================
   16. AGENT LOOP DIAGRAM: <div class="loop" data-loop>
       A zoomed-out, five-node view of the agent loop: user
       message → LLM processes → LLM acts → goal check → loop
       back (repeat process/act/decide) or move on to respond.
       Triggered by sending the prefilled chat message, the same
       way trace/vs are triggered by a run button. The input and
       send button are disabled for the length of the run so the
       learner can't fire a second message mid-loop.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-loop]").forEach((root) => {
    const form = root.querySelector("[data-loop-form]");
    const input = root.querySelector("[data-loop-input]");
    const send = root.querySelector("[data-loop-send]");
    const steps = Array.from(root.querySelectorAll(".loop__step"));
    const flagAgain = root.querySelector('[data-loop-flag="again"]');
    const flagDone = root.querySelector('[data-loop-flag="done"]');
    const toolEl = root.querySelector("[data-loop-tool]");
    if (!form || !input || !send || !steps.length) return;

    const byNode = (name) => steps.find((s) => s.dataset.node === name);
    const reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const showFlag = (which) => {
      if (flagAgain) flagAgain.classList.toggle("is-active", which === "again");
      if (flagDone) flagDone.classList.toggle("is-active", which === "done");
    };
    const reset = () => {
      steps.forEach((s) => s.classList.remove("is-active", "is-done"));
      showFlag(null);
    };
    const lock = () => { input.disabled = true; send.disabled = true; send.textContent = "Sending…"; };
    const unlock = () => { input.disabled = false; send.disabled = false; send.textContent = "↺ Send again"; };

    // Three passes through think → act → check, a different tool call each
    // time, "again" on the first two checks and "done" on the third, then
    // respond.
    const frames = [
      { node: "input" },
      { node: "process" },
      { node: "act", tool: "read_file" },
      { node: "decide" },
      { choice: "again" },
      { node: "process" },
      { node: "act", tool: "edit_file" },
      { node: "decide" },
      { choice: "again" },
      { node: "process" },
      { node: "act", tool: "run_tests" },
      { node: "decide" },
      { choice: "done" },
      { node: "respond" },
    ];
    const step = 2400; // ms per node hop; err slow so a learner can read each one

    let playing = false;
    function play() {
      if (playing) return;
      playing = true;
      reset();
      lock();

      const lastTool = frames.filter((f) => f.tool).pop();
      if (reduce) {
        steps.forEach((s) => s.classList.add("is-done"));
        showFlag("done");
        if (toolEl && lastTool) toolEl.textContent = lastTool.tool;
        playing = false;
        unlock();
        return;
      }

      frames.forEach((f, i) => {
        setTimeout(() => {
          steps.forEach((s) => s.classList.remove("is-active"));
          const el = byNode(f.node);
          if (el) el.classList.add("is-active", "is-done");
          if (toolEl && f.tool) toolEl.textContent = f.tool;
          showFlag(f.choice || null);
        }, i * step);
      });
      setTimeout(() => { playing = false; unlock(); }, frames.length * step);
    }

    form.addEventListener("submit", (e) => { e.preventDefault(); play(); });
  });
})();
