/* widgets.js: loader + shared helpers for the interactive lesson components.
   Each widget type now lives in its own file under assets/js/widgets/, a
   self-contained IIFE that scans the DOM for its markup. This file keeps the
   handful of helpers they share on window.__AS_WIDGETS__, then loads each part.

   Why a loader instead of ES modules: the site has no build step and must run
   from file:// (see CLAUDE.md). ES-module imports are blocked by CORS under
   file://; classic scripts injected at runtime are not. Pages still reference
   only this one script, so their <script src> paths never change. */
(function () {
  "use strict";

  // Pass/fail marks are Lucide placeholders; call icons() after injecting
  // them so createIcons() swaps them for SVGs (see window.renderIcons in core.js).
  const CHECK = '<i data-lucide="check" aria-hidden="true"></i>';
  const CROSS = '<i data-lucide="x" aria-hidden="true"></i>';
  const icons = () => { if (window.renderIcons) window.renderIcons(); };

  // Review capstone: an activity carrying data-challenge announces itself
  // solved by bubbling a "review:solved" event; the scoreboard tallies.
  const solved = (el) => {
    if (el && el.dataset.challenge) {
      el.dispatchEvent(new CustomEvent("review:solved", { bubbles: true, detail: { id: el.dataset.challenge } }));
    }
  };

  // Fisher–Yates; used by the matcher and sequence widgets.
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // The surface each split widget file reads from. Set before any part loads.
  window.__AS_WIDGETS__ = { CHECK, CROSS, icons, solved, shuffle };

  // Load each widget type. Resolve the folder relative to this script's own URL
  // so it works from any page depth and under file://. async=false keeps the
  // parts executing in listed order; each still runs after the DOM is parsed
  // (this script is the last thing in <body>).
  const here = (document.currentScript && document.currentScript.src) || "";
  const base = here.replace(/[^/]*$/, "") + "widgets/";
  const PARTS = [
    "quiz", "editor", "walk", "drill", "dtree", "vs", "ctxwin",
    "ctxfill", "trace", "cmdex", "infotip", "match", "seq", "flip", "term", "loop",
  ];
  const VERSION = "redesign-pilot-20260708-ctxfill-button-labels";
  PARTS.forEach((name) => {
    const s = document.createElement("script");
    s.src = base + name + ".js?v=" + VERSION;
    s.async = false;
    document.head.appendChild(s);
  });
})();
