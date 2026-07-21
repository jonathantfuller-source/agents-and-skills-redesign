/* course.js: renders the course list on the landing page and reflects
   completion progress stored in localStorage by module pages. */
(function () {
  "use strict";
  const C = window.CURRICULUM;
  if (!C) return;

  const PROGRESS_KEY = "as_progress_v1";
  function getProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; }
    catch (e) { return {}; }
  }

  const list = document.getElementById("courseList");
  const progressBar = document.getElementById("courseProgress");

  function render(reveal) {
    const done = getProgress();
    if (list) {
      list.innerHTML = buildList(done);
      // On a live re-render the reveal observer has already fired, so the fresh
      // rows would stay hidden, so mark them in-view immediately.
      if (reveal) list.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
    }
    if (progressBar) renderProgress(done);
    if (window.renderIcons) window.renderIcons();
  }

  function renderProgress(done) {
    const total = C.modules.length;
    const count = C.modules.filter((m) => done[m.slug]).length;
    if (count === 0) { progressBar.hidden = true; progressBar.innerHTML = ""; return; }
    progressBar.hidden = false;
    progressBar.innerHTML = `
      <span class="course__count">${count} of ${total} modules complete</span>
      <button type="button" class="course__reset" id="courseReset">
        <i data-lucide="rotate-ccw" aria-hidden="true"></i>
        Reset progress
      </button>`;
    const btn = progressBar.querySelector("#courseReset");
    btn.addEventListener("click", function () {
      try { localStorage.removeItem(PROGRESS_KEY); } catch (e) { /* ignore */ }
      render(true);
    });
  }

  function buildList(done) {
    return C.modules
      .map((m) => {
        const isDone = !!done[m.slug];
        return `
        <a class="mrow reveal ${isDone ? "is-done" : ""}" href="modules/${m.slug}.html" data-d="${(m.n - 1) % 3}">
          <div class="mrow__n">${String(m.n).padStart(2, "0")}</div>
          <div class="mrow__body">
            <span class="mrow__tag">${m.tag}</span>
            <h3>${m.title}</h3>
            <p>${m.summary}</p>
          </div>
          <div class="mrow__meta">
            <span class="mrow__done" aria-label="Completed">
              <i data-lucide="check" aria-hidden="true"></i>
              Done
            </span>
            <span class="mrow__min">${m.minutes} min</span>
            <span class="mrow__go" aria-hidden="true"><i data-lucide="chevron-right" aria-hidden="true"></i></span>
          </div>
        </a>`;
      })
      .join("");
  }

  render();
})();
