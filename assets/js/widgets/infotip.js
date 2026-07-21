/* ============================================================
   10. INFO TOOLTIP: <span class="infotip" data-infotip>
         <button class="infotip__btn" aria-expanded="false">…</button>
         <span class="infotip__pop" role="tooltip">…</span>
       The explanation is real text in the HTML. Hover/focus reveal
       is pure CSS; JS only adds click-to-pin (.is-open) so touch and
       mouse users can toggle it, with Escape + outside-click to close.
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-infotip]").forEach((tip) => {
    const btn = tip.querySelector(".infotip__btn");
    if (!btn) return;
    const close = () => { tip.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); };
    const open = () => { tip.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      tip.classList.contains("is-open") ? close() : open();
    });
    btn.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); btn.blur(); } });
    document.addEventListener("click", (e) => { if (!tip.contains(e.target)) close(); });
  });
})();
