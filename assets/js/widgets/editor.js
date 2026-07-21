/* ============================================================
   2. LIVE SKILL.md EDITOR: <div class="editor" data-editor>
      contains a <textarea data-src> and an output #id passed via data-out
   ============================================================ */
(function () {
  "use strict";
  const { CHECK, CROSS, icons } = window.__AS_WIDGETS__;

  document.querySelectorAll("[data-editor]").forEach((ed) => {
    const ta = ed.querySelector("textarea");
    const out = ed.querySelector("[data-out]");
    if (!ta || !out) return;
    const folderInput = ed.querySelector("[data-folder]");
    const tree = ed.querySelector("[data-tree]");
    const treeMark = ed.querySelector("[data-tree-mark]");

    const RESERVED = ["anthropic", "claude"];

    function parse(text) {
      const res = { name: "", description: "", body: "", hasFrontmatter: false, keys: {} };
      const m = text.match(/^﻿?---\s*\n([\s\S]*?)\n---\s*(\n[\s\S]*)?$/);
      if (!m) { res.body = text.trim(); return res; }
      res.hasFrontmatter = true;
      res.body = (m[2] || "").trim();
      // naive YAML: key: value, supports > and | block scalars minimally
      const lines = m[1].split("\n");
      let curKey = null, buf = [];
      const flush = () => { if (curKey) res.keys[curKey] = buf.join(" ").trim(); buf = []; };
      lines.forEach((ln) => {
        const kv = ln.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
        if (kv && !/^\s/.test(ln)) {
          flush();
          curKey = kv[1];
          const v = kv[2].trim();
          if (v === ">" || v === "|" || v === ">-" || v === "|-") buf = [];
          else buf = [v.replace(/^["']|["']$/g, "")];
        } else if (curKey) {
          buf.push(ln.trim().replace(/^["']|["']$/g, ""));
        }
      });
      flush();
      res.name = res.keys.name || "";
      res.description = res.keys.description || "";
      return res;
    }

    function slugToCmd(name) {
      return name ? "/" + name.trim().toLowerCase().replace(/\s+/g, "-") : "/…";
    }

    function checkRow(ok, warnText, okText) {
      return `<li class="echeck ${ok ? "ok" : "warn"}">${ok ? CHECK : CROSS}<span>${ok ? okText : warnText}</span></li>`;
    }

    function render() {
      const p = parse(ta.value);
      const nameOk = /^[a-z0-9-]{1,64}$/.test(p.name) && !RESERVED.some((r) => p.name.includes(r));
      const descLen = p.description.length;
      const descOk = descLen > 0 && descLen <= 1024;
      const descRich = descLen >= 25; // has enough to trigger well
      const firstPerson = /\b(i |i'|i can|let me|we )/i.test(p.description);

      // The folder name is what maps to the command; the learner must match it to `name`.
      const folder = folderInput ? folderInput.value.trim() : "";
      const folderMatch = !!p.name && folder === p.name;
      const folderMiss = folder.length > 0 && !folderMatch;
      if (tree) {
        tree.classList.toggle("is-match", folderMatch);
        tree.classList.toggle("is-miss", folderMiss);
      }
      if (treeMark) treeMark.innerHTML = folderMatch ? CHECK : folderMiss ? CROSS : "";

      // Directory name drives the command; fall back to `name` until the folder is typed.
      const cmd = slugToCmd(folder || p.name);

      out.innerHTML = `
        <div class="editor__cmd">Invokes as <b>${cmd}</b></div>
        <div class="editor__cmdlab">The directory / <code>name</code> becomes the command.</div>
        <div class="ecard">
          <div class="ecard__name">${p.name || "unnamed-skill"}</div>
          <div class="ecard__desc ${p.description ? "" : "empty"}">${p.description || "No description: the agent has nothing to match on."}</div>
        </div>
        <ul class="echecks">
          ${checkRow(p.hasFrontmatter, "No YAML frontmatter found (need --- … ---).", "Frontmatter block detected.")}
          ${checkRow(!!p.name, "Missing <b>name</b>.", "Has a <b>name</b>.")}
          ${checkRow(nameOk, "Name must be lowercase, digits, hyphens, and avoid reserved words.", "Name is valid (kebab-case).")}
          ${checkRow(descOk, "Missing or oversized <b>description</b> (1–1024 chars).", "Description present and within length.")}
          ${checkRow(descRich && !firstPerson, firstPerson ? "Write in third person; it's injected into the system prompt." : "Description is thin: add what it does AND when to use it.", "Description reads well for discovery.")}
          ${checkRow(folderMatch, folder.length === 0 ? "Name the folder to match the <b>name</b> above." : "Folder name doesn't match <b>name</b>; they must be identical.", "Folder name matches <b>name</b>; this is your <code>/command</code>.")}
        </ul>`;
      icons();
    }
    ta.addEventListener("input", render);
    if (folderInput) folderInput.addEventListener("input", render);
    render();
  });
})();
