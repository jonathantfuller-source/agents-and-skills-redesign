/* ============================================================
   13. FLIP CARDS: <div class="flip" data-flip data-challenge="…">
         <button class="flip__card" data-flip-card>
           <span class="flip__face flip__front">Term</span>
           <span class="flip__face flip__back">Definition</span>
         </button> …
       Click/Enter flips a card. Marked solved once every card is flipped once.
   ============================================================ */
(function () {
  "use strict";
  const { solved } = window.__AS_WIDGETS__;

  document.querySelectorAll("[data-flip]").forEach((root) => {
    const cards = Array.from(root.querySelectorAll("[data-flip-card]"));
    if (!cards.length) return;
    const seen = new Set();
    let done = false;
    cards.forEach((card, i) => {
      card.setAttribute("type", "button");
      card.addEventListener("click", () => {
        card.classList.toggle("is-flipped");
        seen.add(i);
        if (seen.size === cards.length && !done) { done = true; solved(root); }
      });
    });
  });
})();
