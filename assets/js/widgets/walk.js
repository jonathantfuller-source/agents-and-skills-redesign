/* ============================================================
   3. ANNOTATED WALKTHROUGH: <div class="walk" data-walk>
      .walk__code with <span class="ln" data-note="1">…</span>
      .walk__notes with <div class="walk__note" data-note="1">…</div>
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-walk]").forEach((walk) => {
    const lns = Array.from(walk.querySelectorAll(".ln[data-note]"));
    const notes = Array.from(walk.querySelectorAll(".walk__note"));
    lns.forEach((ln) => {
      ln.dataset.badge = ln.dataset.note;
      ln.setAttribute("tabindex", "0");
      ln.setAttribute("role", "button");
      const activate = () => {
        const id = ln.dataset.note;
        lns.forEach((l) => l.classList.toggle("is-active", l.dataset.note === id));
        notes.forEach((n) => n.classList.toggle("is-shown", n.dataset.note === id));
      };
      ln.addEventListener("click", activate);
      ln.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); } });
    });
    // open the first note by default
    if (lns[0]) lns[0].click();
  });
})();
