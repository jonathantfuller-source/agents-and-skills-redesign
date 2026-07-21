/* ============================================================
   1. QUIZ: <div class="quiz" data-answer="1">
      <p class="quiz__q">…</p>
      <div class="quiz__opts">
        <button data-opt data-explain="…">A</button> …
      </div>
   ============================================================ */
(function () {
  "use strict";
  const { CHECK, CROSS, icons, solved } = window.__AS_WIDGETS__;

  document.querySelectorAll(".quiz").forEach((quiz) => {
    const correct = parseInt(quiz.dataset.answer, 10);
    const opts = Array.from(quiz.querySelectorAll("[data-opt]"));
    const explain = quiz.querySelector(".qexplain");
    opts.forEach((btn, i) => {
      // give each option a mark + wrap label
      const label = btn.innerHTML;
      btn.innerHTML = `<span class="qopt__mark">${CHECK}</span><span>${label}</span>`;
      btn.classList.add("qopt");
      btn.setAttribute("type", "button");
      btn.addEventListener("click", () => {
        if (quiz.dataset.answered) return;
        quiz.dataset.answered = "1";
        const right = i === correct;
        opts.forEach((o, oi) => {
          o.disabled = true;
          if (oi === correct) o.classList.add("correct");
          if (oi === i && !right) { o.classList.add("wrong"); o.querySelector(".qopt__mark").innerHTML = CROSS; }
        });
        icons();
        if (explain) {
          const chosen = btn.dataset.explain || "";
          explain.innerHTML =
            `<span class="verdict ${right ? "ok" : "no"}">${right ? "Correct." : "Not quite."}</span> ` +
            (right ? (quiz.dataset.explain || chosen) : chosen);
          explain.classList.add("is-shown");
        }
        if (right) solved(quiz);   // count toward the review scoreboard, if any
      });
    });
    icons();  // render the freshly-injected CHECK marks
  });
})();
