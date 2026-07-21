/* ============================================================
   4. DEBUG DRILL: <div class="drill" data-drill data-total="4">
      code with <span class="flaw" data-flaw="1">…</span>
      .drill__found with <div class="dfind" data-flaw="1">…</div>
   ============================================================ */
(function () {
  "use strict";
  const { solved } = window.__AS_WIDGETS__;

  document.querySelectorAll("[data-drill]").forEach((drill) => {
    const flaws = Array.from(drill.querySelectorAll(".flaw"));
    const finds = Array.from(drill.querySelectorAll(".dfind"));
    const total = flaws.length;
    const scoreEl = drill.querySelector(".drill__score");
    const found = new Set();
    let drillEmitted = false;
    function update() {
      if (scoreEl) {
        scoreEl.textContent = `${found.size} / ${total} found`;
        scoreEl.classList.toggle("done", found.size === total);
      }
      if (total > 0 && found.size === total && !drillEmitted) { drillEmitted = true; solved(drill); }
    }
    flaws.forEach((f) => {
      f.setAttribute("tabindex", "0");
      f.setAttribute("role", "button");
      const reveal = () => {
        const id = f.dataset.flaw;
        f.classList.add("found");
        found.add(id);
        finds.forEach((n) => { if (n.dataset.flaw === id) n.classList.add("is-shown"); });
        update();
      };
      f.addEventListener("click", reveal);
      f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reveal(); } });
    });
    update();
  });
})();
