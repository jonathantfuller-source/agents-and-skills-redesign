/* ============================================================
   5. DECISION TREE: window.DTREE holds node graph; markup:
      <div class="dtree" data-dtree></div>
   ============================================================ */
(function () {
  "use strict";

  document.querySelectorAll("[data-dtree]").forEach((el) => {
    const tree = window.DTREE;
    if (!tree) return;
    const start = "start";
    function renderNode(id) {
      const node = tree[id];
      if (!node) return;
      if (node.result) {
        el.innerHTML = `
          <div class="dtree__result is-shown">
            <span class="dtree__badge">${node.result}</span>
            <p class="dtree__why">${node.why}</p>
            <button class="dtree__restart" type="button">↺ Start over</button>
          </div>`;
        el.querySelector(".dtree__restart").addEventListener("click", () => renderNode(start));
        return;
      }
      el.innerHTML = `
        <div class="dtree__q">${node.q}</div>
        <div class="dtree__opts">
          ${node.opts.map((o, i) => `<button type="button" data-go="${o.to}">${o.label}</button>`).join("")}
        </div>`;
      el.querySelectorAll("[data-go]").forEach((b) =>
        b.addEventListener("click", () => renderNode(b.dataset.go))
      );
    }
    renderNode(start);
  });
})();
