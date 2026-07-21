/* ============================================================
   12. SEQUENCE ORDER: <div class="seq" data-seq data-challenge="…">
         <ol class="seq__list" data-seq-list>
           <li class="seq__item" data-order="1">…</li>  ← authored in CORRECT order
         </ol>
         <button data-seq-check>Check</button>
         <button data-seq-shuffle>Shuffle</button>
         <p class="seq__status" data-seq-status></p>
       JS scrambles on load; reorder by drag or the injected ↑/↓ buttons.
   ============================================================ */
(function () {
  "use strict";
  const { shuffle, solved } = window.__AS_WIDGETS__;

  document.querySelectorAll("[data-seq]").forEach((root) => {
    const list = root.querySelector("[data-seq-list]");
    const checkBtn = root.querySelector("[data-seq-check]");
    const shuffleBtn = root.querySelector("[data-seq-shuffle]");
    const status = root.querySelector("[data-seq-status]");
    if (!list) return;
    const items = Array.from(list.querySelectorAll(".seq__item"));
    let done = false, dragging = null;

    items.forEach((it) => {
      it.setAttribute("draggable", "true");
      const ctrl = document.createElement("span");
      ctrl.className = "seq__ctrl";
      ctrl.innerHTML =
        '<button type="button" class="seq__up" aria-label="Move up">&#9650;</button>' +
        '<button type="button" class="seq__down" aria-label="Move down">&#9660;</button>';
      it.appendChild(ctrl);
      ctrl.querySelector(".seq__up").addEventListener("click", () => { const p = it.previousElementSibling; if (p) { list.insertBefore(it, p); clearMarks(); } });
      ctrl.querySelector(".seq__down").addEventListener("click", () => { const n = it.nextElementSibling; if (n) { list.insertBefore(n, it); clearMarks(); } });
      it.addEventListener("dragstart", () => { dragging = it; it.classList.add("is-dragging"); });
      it.addEventListener("dragend", () => { it.classList.remove("is-dragging"); dragging = null; });
      it.addEventListener("dragover", (e) => {
        e.preventDefault();
        if (!dragging || dragging === it) return;
        const r = it.getBoundingClientRect();
        const after = e.clientY > r.top + r.height / 2;
        list.insertBefore(dragging, after ? it.nextElementSibling : it);
        clearMarks();
      });
    });

    function clearMarks() { items.forEach((i) => i.classList.remove("is-right", "is-wrong")); if (status) status.textContent = ""; }

    function check() {
      const order = Array.from(list.querySelectorAll(".seq__item"));
      let ok = true;
      order.forEach((it, i) => {
        const right = parseInt(it.dataset.order, 10) === i + 1;
        it.classList.toggle("is-right", right);
        it.classList.toggle("is-wrong", !right);
        if (!right) ok = false;
      });
      if (status) {
        status.textContent = ok ? "Perfect, that's the loop." : "Not yet: nudge the highlighted rows.";
        status.classList.toggle("done", ok);
      }
      if (ok && !done) { done = true; solved(root); }
    }

    if (checkBtn) checkBtn.addEventListener("click", check);
    if (shuffleBtn) shuffleBtn.addEventListener("click", () => { shuffle(items).forEach((i) => list.appendChild(i)); clearMarks(); });
    shuffle(items.slice()).forEach((i) => list.appendChild(i));   // scramble on load
  });
})();
