/* ============================================================
   9. CLI COMMAND EXPLAINER: <div class="cmdex" data-cmdex>
      A live input (data-cmdex-in) whose value is parsed on every
      keystroke and explained in data-cmdex-out: what the base
      command does + a safety verdict (safe / caution / danger)
      to build the judgment for approving an agent's shell call.
      Example chips (.cmdex__ex[data-cmd]) fill the input.
   ============================================================ */
(function () {
  "use strict";
  const { icons } = window.__AS_WIDGETS__;

  document.querySelectorAll("[data-cmdex]").forEach((root) => {
    const input = root.querySelector("[data-cmdex-in]");
    const out = root.querySelector("[data-cmdex-out]");
    if (!input || !out) return;

    // Base knowledge for ~10 common commands. verdict drives the badge color.
    const DICT = {
      ls:    { sum: "Lists files and directories.", verdict: "safe", why: "Read-only: it shows what's there and changes nothing. Safe to always allow." },
      cat:   { sum: "Prints a file's contents to the screen.", verdict: "safe", why: "Read-only. It only reads the file; nothing is modified." },
      grep:  { sum: "Searches text for lines matching a pattern.", verdict: "safe", why: "Read-only search. It reads files but never writes to them." },
      find:  { sum: "Walks the file tree for files matching criteria.", verdict: "safe", why: "Read-only on its own; it just lists matches." },
      cp:    { sum: "Copies files or directories.", verdict: "caution", why: "Writes new files and can silently overwrite an existing destination. Check the target path." },
      mv:    { sum: "Moves or renames files.", verdict: "caution", why: "Can overwrite the destination and removes the original path. Confirm both sides." },
      rm:    { sum: "Deletes files permanently.", verdict: "danger", why: "There's no recycle bin; deleted is gone. Read the exact target before approving." },
      chmod: { sum: "Changes file permissions.", verdict: "caution", why: "Can expose or lock files. 777 grants everyone full access, a red flag." },
      curl:  { sum: "Transfers data over the network.", verdict: "caution", why: "Reaches the internet. Fine for fetching a file, dangerous if the output is piped into a shell." },
      wget:  { sum: "Downloads files over the network.", verdict: "caution", why: "Reaches the internet to fetch files. Check where it saves and what it fetches." },
      git:   { sum: "Runs a version-control operation.", verdict: "caution", why: "Most subcommands are safe, but --force, reset --hard, and clean -fd can destroy uncommitted work." },
      echo:  { sum: "Prints text to the screen.", verdict: "safe", why: "Read-only, unless its output is redirected into a file with >." },
      mkdir: { sum: "Creates a directory.", verdict: "safe", why: "Only adds a folder; it doesn't touch existing files." },
    };

    const LABEL = { safe: "Safe to approve", caution: "Approve with care", danger: "Look closely first" };

    const esc = (s) => s.replace(/[&<>"]/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    function analyze(raw) {
      const text = raw.trim();
      if (!text) return null;
      // strip a leading sudo, but remember it
      const sudo = /^sudo\s+/.test(text);
      const body = text.replace(/^sudo\s+/, "");
      const cmd = (body.split(/\s+/)[0] || "").split("/").pop();  // handle /usr/bin/rm
      const base = DICT[cmd];
      if (!base) {
        return { cmd, sum: "Not one of the common commands in this explainer.",
          verdict: "unknown", notes: ["Unknown here doesn't mean safe. If you don't recognize it, read the man page or deny until you do."] };
      }
      let verdict = base.verdict;
      const notes = [base.why];

      // Flag / pattern signals that raise the stakes.
      if (/\|\s*(sh|bash|zsh)\b/.test(body)) {
        verdict = "danger";
        notes.push("It pipes downloaded content straight into a shell, running code you haven't read. Rarely worth approving.");
      }
      if (cmd === "rm" && /\s-\w*[rf]/.test(body)) {
        verdict = "danger";
        notes.push("-r recurses into directories and -f skips every confirmation: the classic way to erase far more than intended.");
      }
      if (/\*/.test(body) && (cmd === "rm" || cmd === "mv" || cmd === "cp")) {
        notes.push("The wildcard * expands to many files at once; confirm exactly what it matches.");
      }
      if (cmd === "find" && /\s-(delete|exec)\b/.test(body)) {
        verdict = "danger";
        notes.push("-delete / -exec turn a harmless search into a bulk action across every match.");
      }
      if (cmd === "chmod" && /\b777\b/.test(body)) {
        verdict = "danger";
        notes.push("777 gives every user full read/write/execute, almost never what you actually want.");
      }
      if (cmd === "git" && /(--force|-f\b|reset\s+--hard|clean\s+-\w*f)/.test(body)) {
        verdict = "danger";
        notes.push("This git flag can permanently discard commits or uncommitted changes.");
      }
      if (sudo) {
        if (verdict === "safe") verdict = "caution";
        notes.push("sudo runs it as root; mistakes hit the whole system, not just your project.");
      }
      return { cmd, sum: base.sum, verdict, notes };
    }

    function render() {
      const r = analyze(input.value);
      if (!r) {
        out.innerHTML = '<p class="cmdex__hint">Type a command above, or tap one below, to see what it does and how risky it is to approve.</p>';
        return;
      }
      const label = LABEL[r.verdict] || "Unrecognized";
      const notes = r.notes.map((n) => `<li>${esc(n)}</li>`).join("");
      out.innerHTML =
        `<div class="cmdex__verdict cmdex__verdict--${r.verdict}">` +
          `<span class="cmdex__badge">${esc(label)}</span>` +
          `<span class="cmdex__cmd"><code>${esc(r.cmd)}</code>: ${esc(r.sum)}</span>` +
        `</div>` +
        `<ul class="cmdex__notes">${notes}</ul>`;
      icons();
    }

    input.addEventListener("input", render);
    root.querySelectorAll(".cmdex__ex").forEach((ex) => {
      ex.addEventListener("click", () => {
        input.value = ex.dataset.cmd || "";
        render();
        input.focus();
      });
    });
    render();   // initial state on load
  });
})();
