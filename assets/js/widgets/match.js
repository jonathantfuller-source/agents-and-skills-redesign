/* ============================================================
   11. TERM MATCHER: <div class="match" data-match data-challenge="…">
         <div class="match__bank" data-match-bank></div>
         <ul class="match__slots">
           <li class="match__slot" data-accept="key">
             <span class="match__def">definition…</span>
             <span class="match__drop" data-match-drop>
               <span class="chip" data-term="key">Term</span>   ← correct chip, authored here
             </span>
           </li> …
         </ul>
         <p class="match__status" data-match-status></p>
       Static HTML reads as a correct term→definition glossary. On load JS lifts
       every chip out to a shuffled bank; the learner re-matches them. Works by
       click-to-pick-then-click-slot (keyboard + touch) and by native drag.
   ============================================================ */
(function () {
  "use strict";
  const { shuffle, solved } = window.__AS_WIDGETS__;

  document.querySelectorAll("[data-match]").forEach((root) => {
    const bank = root.querySelector("[data-match-bank]");
    const drops = Array.from(root.querySelectorAll("[data-match-drop]"));
    const slots = Array.from(root.querySelectorAll(".match__slot"));
    const status = root.querySelector("[data-match-status]");
    if (!bank || !drops.length) return;

    const chips = [];
    drops.forEach((d) => { const c = d.querySelector(".chip"); if (c) chips.push(c); });
    const total = chips.length;
    let picked = null, done = false;

    function setPicked(chip) {
      if (picked && picked !== chip) picked.classList.remove("is-picked");
      picked = chip || null;
      if (picked) picked.classList.add("is-picked");
      bank.classList.toggle("is-armed", !!picked);
      drops.forEach((d) => d.classList.toggle("is-armed", !!picked));
    }

    function refresh() {
      let ok = 0;
      slots.forEach((s) => {
        const drop = s.querySelector("[data-match-drop]");
        const c = drop.querySelector(".chip");
        drop.classList.toggle("is-empty", !c);
        if (c) {
          const right = c.dataset.term === s.dataset.accept;
          c.classList.toggle("is-correct", right);
          c.classList.toggle("is-wrong", !right);
          if (right) ok++;
        }
      });
      if (status) {
        status.textContent = ok + " / " + total + " matched";
        status.classList.toggle("done", ok === total);
      }
      if (ok === total && !done) { done = true; solved(root); }
    }

    function place(chip, target) {   // target is a drop zone or the bank
      target.appendChild(chip);
      if (target === bank) chip.classList.remove("is-correct", "is-wrong");
      setPicked(null);
      refresh();
    }

    function prep(chip) {
      chip.setAttribute("tabindex", "0");
      chip.setAttribute("role", "button");
      chip.setAttribute("draggable", "true");
      chip.addEventListener("click", (e) => { e.stopPropagation(); setPicked(picked === chip ? null : chip); });
      chip.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPicked(picked === chip ? null : chip); }
      });
      chip.addEventListener("dragstart", (e) => { setPicked(chip); if (e.dataTransfer) e.dataTransfer.effectAllowed = "move"; });
      chip.addEventListener("dragend", () => bank.classList.remove("is-armed"));
    }

    function dropTarget(el) {
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      el.addEventListener("click", () => { if (picked) place(picked, el); });
      el.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && picked) { e.preventDefault(); place(picked, el); }
      });
      el.addEventListener("dragover", (e) => { e.preventDefault(); el.classList.add("is-over"); });
      el.addEventListener("dragleave", () => el.classList.remove("is-over"));
      el.addEventListener("drop", (e) => { e.preventDefault(); el.classList.remove("is-over"); if (picked) place(picked, el); });
    }

    chips.forEach(prep);
    drops.forEach(dropTarget);
    dropTarget(bank);
    shuffle(chips.slice()).forEach((c) => bank.appendChild(c));
    refresh();
  });
})();
