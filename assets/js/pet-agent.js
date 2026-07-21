/* ==========================================================================
   pet-agent.js — draggable pet companion + Anthropic-backed chat
   --------------------------------------------------------------------------
   A single self-contained IIFE (no exports/imports, matches house pattern).
   - Renders the "Female" sprite companion in the upper-right corner.
   - The pet is draggable anywhere on the page (position persists).
   - Clicking the pet opens a chat panel that answers questions about the
     course by calling the Anthropic Messages API directly from the browser.
   - Respects prefers-reduced-motion (window.__REDUCED_MOTION__): the sprite
     shows a single static frame and never animates.
   - Monochrome UI using the shared design tokens; no new hues.

   The Anthropic API key is NEVER hard-coded. On first use the panel asks for
   it and stores it in localStorage under `as_anthropic_key`, on this machine
   only. Anthropic's browser CORS path is opted into with the
   `anthropic-dangerous-direct-browser-access` header.
   ========================================================================== */
(function () {
  "use strict";

  const REDUCED = !!window.__REDUCED_MOTION__;

  /* ---- Config ---------------------------------------------------------- */
  const LS_KEY = "as_anthropic_key";      // API key (this browser only)
  const LS_POS = "as_pet_pos_v1";         // last dragged position
  const MODEL = "claude-sonnet-4-6";        // capable + cost-effective default
  const API_URL = "https://api.anthropic.com/v1/messages";
  const API_VERSION = "2023-06-01";
  const MAX_TOKENS = 1024;

  // Derive the site asset base from this script's own URL so the same file
  // works from the landing page (assets/…) and module pages (../assets/…).
  const SELF = document.currentScript && document.currentScript.src;
  const BASE = SELF ? SELF.replace(/assets\/js\/pet-agent\.js.*$/, "") : "./";
  const SPRITE = BASE + "assets/pet/female.webp";

  /* ---- Sprite atlas (from pet_request.json) ---------------------------- */
  // Sheet: 1536×1872, 8 cols × 9 rows, each cell 192×208.
  const COLS = 8, CELL_W = 192, CELL_H = 208;
  const SCALE = 0.8;                       // render size (20% larger than half)
  const DISP_W = CELL_W * SCALE, DISP_H = CELL_H * SCALE;
  const STATES = {
    idle:    { row: 0, frames: 6, fps: 6 },
    waving:  { row: 3, frames: 4, fps: 8 },
    waiting: { row: 6, frames: 6, fps: 7 },  // "thinking" while awaiting reply
    review:  { row: 8, frames: 6, fps: 6 },
  };

  /* ---- Page awareness ---------------------------------------------------
     Builds a short description of the page the learner is currently on —
     which module, and the text of the lesson sections — so the assistant
     can answer "what does this page mean?"-style questions grounded in
     what's actually on screen, not just the course as a whole. */
  function pageContext() {
    const slug = document.body.getAttribute("data-module");
    const curriculum = window.CURRICULUM;
    const module = curriculum && slug
      ? curriculum.modules.find((m) => m.slug === slug)
      : null;

    const lines = [];
    if (module) {
      lines.push(
        `The learner is currently on module ${module.n} of ` +
        `${curriculum.modules.length}: "${module.title}" (${module.tag}). ` +
        `Summary: ${module.summary}`
      );
    } else {
      lines.push("The learner is currently on the course landing page.");
    }

    const sections = Array.from(document.querySelectorAll(".lesson[data-toc]"));
    if (sections.length) {
      const body = sections
        .map((s) => {
          const label = s.getAttribute("data-toc");
          const text = (s.textContent || "").replace(/\s+/g, " ").trim();
          return `### ${label}\n${text}`;
        })
        .join("\n\n")
        .slice(0, 6000);          // keep the prompt cheap
      lines.push("Full text of this page's lesson sections, in order:\n\n" + body);
    }
    return lines.join("\n\n");
  }

  const SYSTEM_PROMPT =
    "You are the AI Helper embedded in the \"Agents & Skills\" training " +
    "microsite. The course teaches how to extend AI agents with four primitives: " +
    "skills, subagents, slash commands, and hooks. Answer the learner's questions " +
    "clearly and concisely, with concrete examples where useful. Prefer short " +
    "paragraphs and tight lists. If a question is outside the course, still help, " +
    "but keep answers grounded and practical. Use the page context below to ground " +
    "answers in what the learner is actually looking at — reference it by name when " +
    "relevant, but don't recite it back wholesale.\n\n" +
    "--- Page context ---\n" + pageContext();

  /* ---- Styles (injected once) ----------------------------------------- */
  const css = `
  .pet { position: fixed; z-index: 900; width: ${DISP_W}px; height: ${DISP_H}px;
    top: 92px; right: 24px; cursor: grab; touch-action: none; user-select: none;
    background-image: url("${SPRITE}"); background-repeat: no-repeat;
    background-size: ${COLS * CELL_W * SCALE}px auto; image-rendering: auto;
    filter: drop-shadow(0 6px 14px rgba(0,0,0,.18));
    transition: transform var(--dur-1, .2s) ease; }
  .pet:hover { transform: translateY(-2px) scale(1.03); }
  .pet:active { cursor: grabbing; }
  .pet.is-dragging { transition: none; cursor: grabbing; }
  .pet:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; border-radius: 8px; }
  .pet__hint { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
    margin-bottom: 6px; white-space: nowrap; font-size: .72rem; font-weight: 560;
    color: var(--text-2); background: var(--bg); border: 1px solid var(--line-soft);
    padding: 3px 8px; border-radius: var(--radius-sm, 9px); box-shadow: var(--shadow-sm);
    opacity: 0; pointer-events: none; transition: opacity var(--dur-1, .2s); }
  .pet:hover .pet__hint, .pet:focus-visible .pet__hint { opacity: 1; }

  .petchat { position: fixed; z-index: 901; width: min(380px, calc(100vw - 32px));
    max-height: min(560px, calc(100vh - 32px)); display: none; flex-direction: column;
    background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius-lg, 22px);
    box-shadow: var(--shadow-lg); overflow: hidden; font-family: var(--font-ui); }
  .petchat.is-open { display: flex; }
  .petchat__head { display: flex; align-items: center; gap: 10px; padding: 14px 16px;
    border-bottom: 1px solid var(--line-soft); background: var(--bg-sink); }
  .petchat__avatar { width: 34px; height: 34px; flex: 0 0 34px; border-radius: 50%;
    background-image: url("${SPRITE}"); background-repeat: no-repeat;
    background-size: ${COLS * 34}px auto; background-position: 0 0; border: 1px solid var(--line-soft); }
  .petchat__title { font-size: .92rem; font-weight: 620; color: var(--text); line-height: 1.2; }
  .petchat__sub { font-size: .74rem; color: var(--text-3); }
  .petchat__close { margin-left: auto; border: 0; background: transparent; cursor: pointer;
    color: var(--text-3); padding: 4px; border-radius: 6px; line-height: 0; }
  .petchat__close:hover { color: var(--text); background: var(--bg-subtle); }

  .petchat__log { flex: 1 1 auto; overflow-y: auto; padding: 16px; display: flex;
    flex-direction: column; gap: 12px; }
  .petmsg { max-width: 86%; font-size: .86rem; line-height: 1.5; padding: 9px 12px;
    border-radius: 14px; white-space: pre-wrap; word-wrap: break-word; }
  .petmsg--user { align-self: flex-end; background: var(--text); color: #fff;
    border-bottom-right-radius: 5px; }
  .petmsg--bot { align-self: flex-start; background: var(--bg-subtle); color: var(--text);
    border: 1px solid var(--line-soft); border-bottom-left-radius: 5px; white-space: normal; }
  .petmsg--bot > :first-child { margin-top: 0; }
  .petmsg--bot > :last-child { margin-bottom: 0; }
  .petmsg--bot p { margin: 0 0 .6em; }
  .petmsg--bot h1, .petmsg--bot h2, .petmsg--bot h3,
  .petmsg--bot h4, .petmsg--bot h5, .petmsg--bot h6 {
    margin: .8em 0 .4em; font-size: .95rem; font-weight: 620; line-height: 1.3; color: var(--text); }
  .petmsg--bot ul, .petmsg--bot ol { margin: 0 0 .6em; padding-left: 1.3em; }
  .petmsg--bot li { margin: .15em 0; }
  .petmsg--bot li::marker { color: var(--text-3); }
  .petmsg--bot a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
  .petmsg--bot blockquote { margin: 0 0 .6em; padding: .1em 0 .1em .8em;
    border-left: 2px solid var(--line); color: var(--text-2); }
  .petmsg--bot hr { border: 0; border-top: 1px solid var(--line-soft); margin: .7em 0; }
  .petmsg--bot code { font-family: var(--font-mono); font-size: .9em; background: var(--bg);
    border: 1px solid var(--line-soft); border-radius: 5px; padding: 1px 5px; }
  .petmsg--bot pre { margin: 0 0 .6em; padding: 10px 12px; background: var(--bg);
    border: 1px solid var(--line-soft); border-radius: 10px; overflow-x: auto; }
  .petmsg--bot pre code { display: block; border: 0; padding: 0; background: none;
    font-size: .82rem; line-height: 1.45; white-space: pre; }
  .petmsg--err { align-self: stretch; max-width: 100%; background: var(--accent-soft);
    color: var(--accent); border: 1px solid rgba(191,90,60,.25); font-size: .8rem; }
  .petmsg--typing { color: var(--text-3); font-style: italic; }

  .petchat__foot { border-top: 1px solid var(--line-soft); padding: 10px 12px;
    display: flex; gap: 8px; align-items: flex-end; background: var(--bg); }
  .petchat__input { flex: 1 1 auto; resize: none; border: 1px solid var(--line);
    border-radius: 12px; padding: 8px 11px; font: inherit; font-size: .86rem;
    color: var(--text); background: var(--bg); max-height: 120px; line-height: 1.4; }
  .petchat__input:focus { outline: none; border-color: var(--text-3); }
  .petchat__send { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
    border: 0; border-radius: 12px; width: 38px; height: 38px; padding: 0;
    background: var(--text); color: #fff; cursor: pointer; line-height: 0;
    transition: opacity var(--dur-1, .2s); }
  .petchat__send:hover:not(:disabled) { opacity: .85; }
  .petchat__send:disabled { opacity: .4; cursor: not-allowed; }
  .petchat__send svg { width: 18px; height: 18px; }
  .petchat__send--text { width: auto; height: auto; padding: 8px 14px;
    font: inherit; font-size: .84rem; font-weight: 560; line-height: 1.2; }

  .petkey { padding: 16px; display: flex; flex-direction: column; gap: 10px; }
  .petkey p { font-size: .82rem; color: var(--text-2); line-height: 1.5; margin: 0; }
  .petkey small { font-size: .72rem; color: var(--text-3); }
  .petkey input { border: 1px solid var(--line); border-radius: 10px; padding: 8px 11px;
    font: inherit; font-size: .82rem; font-family: var(--font-mono); color: var(--text); }
  .petkey input:focus { outline: none; border-color: var(--text-3); }

  .nav__assistant { display: none; }
  @media (max-width: 720px) {
    .pet { display: none !important; }
    .nav__assistant { display: inline-flex; align-items: center; justify-content: center;
      width: 34px; height: 34px; border: 0; background: none; color: var(--text-2);
      cursor: pointer; border-radius: 8px; padding: 0; }
    .nav__assistant:hover { background: var(--bg-subtle); color: var(--text); }
    .nav__assistant svg { width: 18px; height: 18px; stroke: currentColor; }
    .petchat { left: 16px !important; right: 16px !important; top: calc(var(--nav-h) + 12px) !important;
      width: auto !important; max-height: calc(100vh - var(--nav-h) - 24px) !important; }
  }
  `;
  const styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ---- Build DOM ------------------------------------------------------- */
  const pet = document.createElement("button");
  pet.className = "pet";
  pet.type = "button";
  pet.setAttribute("aria-label", "Open the AI Helper chat");
  pet.innerHTML = '<span class="pet__hint" aria-hidden="true">Ask me anything</span>';

  const chat = document.createElement("aside");
  chat.className = "petchat";
  chat.setAttribute("role", "dialog");
  chat.setAttribute("aria-label", "AI Helper");
  chat.setAttribute("aria-modal", "false");
  chat.innerHTML = `
    <div class="petchat__head">
      <div>
        <div class="petchat__title">AI Helper</div>
      </div>
      <button class="petchat__close" type="button" aria-label="Close chat">
        <i data-lucide="x" width="18" height="18"></i>
      </button>
    </div>
    <div class="petchat__log" data-log role="log" aria-live="polite"></div>
    <form class="petchat__foot" data-form>
      <textarea class="petchat__input" data-input rows="1"
        placeholder="Ask a question…" aria-label="Message"></textarea>
      <button class="petchat__send" type="submit" data-send aria-label="Send message">
        <i data-lucide="send-horizontal" width="18" height="18"></i>
      </button>
    </form>`;

  document.body.appendChild(pet);
  document.body.appendChild(chat);

  // Header entry point: on mobile the floating pet is hidden (it would sit
  // over content and disappear behind other fixed elements while scrolling),
  // so the chat opens from a button inside the fixed nav instead.
  const navLinks = document.querySelector(".nav__links");
  let navBtn = null;
  if (navLinks) {
    navBtn = document.createElement("button");
    navBtn.type = "button";
    navBtn.className = "nav__assistant";
    navBtn.setAttribute("aria-label", "Open the AI Helper chat");
    navBtn.innerHTML = '<i data-lucide="sparkles" aria-hidden="true"></i>';
    navLinks.insertBefore(navBtn, navLinks.querySelector(".nav__cta"));
  }

  if (window.renderIcons) window.renderIcons();

  const logEl = chat.querySelector("[data-log]");
  const formEl = chat.querySelector("[data-form]");
  const inputEl = chat.querySelector("[data-input]");
  const sendEl = chat.querySelector("[data-send]");
  const closeEl = chat.querySelector(".petchat__close");

  /* ---- Sprite animation ------------------------------------------------ */
  let animTimer = null;
  function setState(name) {
    const s = STATES[name] || STATES.idle;
    let frame = 0;
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
    const draw = () => {
      const x = -(frame % s.frames) * CELL_W * SCALE;
      const y = -s.row * CELL_H * SCALE;
      pet.style.backgroundPosition = `${x}px ${y}px`;
    };
    draw();
    if (REDUCED || s.frames <= 1) return;      // static under reduced motion
    animTimer = setInterval(() => { frame++; draw(); }, 1000 / s.fps);
  }
  setState("idle");

  /* ---- Positioning ----------------------------------------------------- */
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function applyPos(left, top) {
    const l = clamp(left, 4, window.innerWidth - DISP_W - 4);
    const t = clamp(top, 4, window.innerHeight - DISP_H - 4);
    pet.style.left = l + "px";
    pet.style.top = t + "px";
    pet.style.right = "auto";
  }

  // Restore last position (else keep the default top-right from CSS).
  try {
    const saved = JSON.parse(localStorage.getItem(LS_POS) || "null");
    if (saved && typeof saved.left === "number") applyPos(saved.left, saved.top);
  } catch (_) {}

  /* ---- Drag vs click --------------------------------------------------- */
  let dragging = false, moved = false, startX = 0, startY = 0, offX = 0, offY = 0;

  pet.addEventListener("pointerdown", (e) => {
    dragging = true; moved = false;
    const r = pet.getBoundingClientRect();
    offX = e.clientX - r.left;
    offY = e.clientY - r.top;
    startX = e.clientX; startY = e.clientY;
    pet.classList.add("is-dragging");
    pet.setPointerCapture(e.pointerId);
  });

  pet.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    if (Math.abs(e.clientX - startX) > 3 || Math.abs(e.clientY - startY) > 3) moved = true;
    applyPos(e.clientX - offX, e.clientY - offY);
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    pet.classList.remove("is-dragging");
    try { pet.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved) {
      const r = pet.getBoundingClientRect();
      localStorage.setItem(LS_POS, JSON.stringify({ left: r.left, top: r.top }));
      positionChat();
    }
  }
  pet.addEventListener("pointerup", endDrag);
  pet.addEventListener("pointercancel", endDrag);

  // A click that wasn't a drag toggles the chat.
  pet.addEventListener("click", (e) => {
    if (moved) { e.preventDefault(); return; }
    toggleChat();
  });

  window.addEventListener("resize", () => {
    const r = pet.getBoundingClientRect();
    applyPos(r.left, r.top);
    if (chat.classList.contains("is-open")) positionChat();
  });

  /* ---- Chat panel placement (next to the pet, clamped) ----------------- */
  function positionChat() {
    const r = pet.getBoundingClientRect();
    const w = chat.offsetWidth || 360;
    const h = chat.offsetHeight || 480;
    const gap = 12;
    // Prefer left of pet if pet is on the right half, else to the right.
    let left = (r.left > window.innerWidth / 2) ? r.left - w - gap : r.right + gap;
    let top = r.top;
    left = clamp(left, 12, window.innerWidth - w - 12);
    top = clamp(top, 12, window.innerHeight - h - 12);
    chat.style.left = left + "px";
    chat.style.top = top + "px";
  }

  /* ---- Open / close ---------------------------------------------------- */
  let greeted = false;
  function toggleChat() {
    chat.classList.contains("is-open") ? closeChat() : openChat();
  }
  function openChat() {
    positionChat();
    chat.classList.add("is-open");
    setState("waving");
    setTimeout(() => setState("idle"), 1400);
    if (!greeted) {
      greeted = true;
      addMsg("bot", "Hi! I'm your AI Helper. Ask me anything about the content of this page and I'll do my best to help you understand it better!");
      if (!getKey()) renderKeyPrompt();
    }
    positionChat();
    setTimeout(() => inputEl.focus(), 50);
  }
  function closeChat() {
    chat.classList.remove("is-open");
    setState("idle");
    (navBtn && navBtn.offsetParent ? navBtn : pet).focus();
  }
  closeEl.addEventListener("click", closeChat);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && chat.classList.contains("is-open")) closeChat();
  });
  if (navBtn) navBtn.addEventListener("click", toggleChat);

  /* ---- API key handling ------------------------------------------------ */
  function getKey() { return (localStorage.getItem(LS_KEY) || "").trim(); }

  function renderKeyPrompt() {
    const box = document.createElement("div");
    box.className = "petkey petmsg--bot petmsg";
    box.style.maxWidth = "100%";
    box.innerHTML = `
      <p><strong>One-time setup.</strong> Paste your Anthropic API key to enable chat.
      It's stored only in this browser (localStorage) and sent directly to Anthropic.</p>
      <input type="password" data-key placeholder="sk-ant-…" autocomplete="off" spellcheck="false" />
      <button class="petchat__send petchat__send--text" type="button" data-savekey>Save key</button>
      <small>Get one at console.anthropic.com → API Keys.</small>`;
    logEl.appendChild(box);
    const keyInput = box.querySelector("[data-key]");
    box.querySelector("[data-savekey]").addEventListener("click", () => {
      const v = keyInput.value.trim();
      if (!v) { keyInput.focus(); return; }
      localStorage.setItem(LS_KEY, v);
      box.remove();
      addMsg("bot", "Great — you're all set. What would you like to know?");
      inputEl.focus();
    });
    keyInput.focus();
  }

  /* ---- Message rendering ----------------------------------------------- */
  const history = [];   // {role, content} pairs for the API

  function esc(s) {
    return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  }
  // Inline spans, run on already-escaped text: `code`, **bold**, *italic*, links.
  function inline(s) {
    return s
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }

  // Render a safe subset of Markdown to HTML for human-readable replies.
  // Everything is escaped first, so no untrusted HTML can reach the DOM.
  function fmt(src) {
    const lines = esc(src).split(/\r?\n/);
    const out = [];
    let list = null;                         // "ul" | "ol" | null
    const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block ```
      const fence = line.match(/^\s*```/);
      if (fence) {
        closeList();
        const buf = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;                                 // skip closing fence
        out.push(`<pre><code>${buf.join("\n")}</code></pre>`);
        continue;
      }
      // Blank line
      if (/^\s*$/.test(line)) { closeList(); i++; continue; }
      // Heading
      const h = line.match(/^\s*(#{1,6})\s+(.*)$/);
      if (h) { closeList(); const n = h[1].length; out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
      // Horizontal rule
      if (/^\s*([-*_])\1\1+\s*$/.test(line)) { closeList(); out.push("<hr>"); i++; continue; }
      // Blockquote (">" is already escaped to "&gt;" at this point)
      const bq = line.match(/^\s*&gt;\s?(.*)$/);
      if (bq) { closeList(); out.push(`<blockquote>${inline(bq[1])}</blockquote>`); i++; continue; }
      // Unordered list item
      const ul = line.match(/^\s*[-*+]\s+(.*)$/);
      if (ul) {
        if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; }
        out.push(`<li>${inline(ul[1])}</li>`); i++; continue;
      }
      // Ordered list item
      const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ol) {
        if (list !== "ol") { closeList(); out.push("<ol>"); list = "ol"; }
        out.push(`<li>${inline(ol[1])}</li>`); i++; continue;
      }
      // Paragraph: gather consecutive plain lines
      closeList();
      const para = [line]; i++;
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^\s*```/.test(lines[i]) &&
             !/^\s*#{1,6}\s/.test(lines[i]) && !/^\s*[-*+]\s/.test(lines[i]) &&
             !/^\s*\d+[.)]\s/.test(lines[i]) && !/^\s*&gt;/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      out.push(`<p>${inline(para.join(" "))}</p>`);
    }
    closeList();
    return out.join("");
  }
  function addMsg(role, text) {
    const bot = role !== "user";
    const el = document.createElement("div");
    el.className = "petmsg petmsg--" + (bot ? "bot" : "user");
    el.innerHTML = bot ? fmt(text) : esc(text);
    logEl.appendChild(el);
    logEl.scrollTop = logEl.scrollHeight;
    return el;
  }
  function addError(text) {
    const el = document.createElement("div");
    el.className = "petmsg petmsg--err";
    el.textContent = text;
    logEl.appendChild(el);
    logEl.scrollTop = logEl.scrollHeight;
  }

  /* ---- Send to Anthropic ----------------------------------------------- */
  let busy = false;

  async function send(text) {
    if (busy) return;
    const key = getKey();
    if (!key) { renderKeyPrompt(); return; }

    addMsg("user", text);
    history.push({ role: "user", content: text });
    busy = true; sendEl.disabled = true;
    setState("waiting");

    const typing = addMsg("bot", "…");
    typing.classList.add("petmsg--typing");

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": API_VERSION,
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          system: SYSTEM_PROMPT,
          messages: history,
        }),
      });

      if (!res.ok) {
        let detail = "";
        try { detail = (await res.json()).error?.message || ""; } catch (_) {}
        typing.remove();
        if (res.status === 401) {
          addError("That API key was rejected (401). Clearing it — please re-enter.");
          localStorage.removeItem(LS_KEY);
          renderKeyPrompt();
        } else {
          addError(`Request failed (${res.status}). ${detail}`);
        }
        history.pop();  // drop the unanswered user turn
        return;
      }

      const data = await res.json();
      const reply = (data.content || [])
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n").trim() || "(no response)";
      typing.remove();
      addMsg("bot", reply);
      history.push({ role: "assistant", content: reply });
    } catch (err) {
      typing.remove();
      addError("Network error: " + (err && err.message ? err.message : String(err)));
      history.pop();
    } finally {
      busy = false; sendEl.disabled = false;
      setState("idle");
      inputEl.focus();
    }
  }

  /* ---- Input wiring ---------------------------------------------------- */
  function autosize() {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + "px";
  }
  inputEl.addEventListener("input", autosize);
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); formEl.requestSubmit(); }
  });
  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = ""; autosize();
    send(text);
  });
})();
