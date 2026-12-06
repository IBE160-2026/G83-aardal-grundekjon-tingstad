// Claude Code UserPromptSubmit hook: appends each prompt verbatim to
// .logs/<user-slug>/promptlogg.md, as evidence for grading criterion 1 (saved prompts).
//
// Each group member enables it in their own .claude/settings.local.json (see .logs/README.md).
// The slug follows the sesjonslogg skill: kebab-case of `git config user.name`, with
// æ → ae, ø → o and å → a, so "Caroline Grundekjøn" becomes caroline-grundekjon.
//
// The hook must never block a prompt: on any error it writes to stderr and exits 0.

import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

// Session commands without content. /clear is kept on purpose: it shows where a context was reset.
const SKIP_COMMANDS = new Set([
  "/exit",
  "/compact",
  "/model",
  "/login",
  "/logout",
  "/resume",
  "/config",
  "/cost",
  "/status",
  "/hooks",
]);

// Text the harness submits on the user's behalf (background-task events etc.) is not a prompt.
const HARNESS_PREFIXES = ["<task-notification", "<system-reminder", "[SYSTEM NOTIFICATION"];

export function slugify(name) {
  return name
    .toLowerCase()
    .replaceAll("æ", "ae")
    .replaceAll("ø", "o")
    .replaceAll("å", "a")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function shouldLog(prompt) {
  if (!prompt) return false;
  if (SKIP_COMMANDS.has(prompt.split(/\s+/)[0].toLowerCase())) return false;
  return !HARNESS_PREFIXES.some((prefix) => prompt.startsWith(prefix));
}

export function formatEntry(prompt, sessionId, existing, now = new Date()) {
  const marker = `session \`${sessionId}\``;
  const headings = existing.split(/\r?\n/).filter((line) => line.startsWith("## "));
  let out = existing && !existing.endsWith("\n") ? "\n" : "";
  if (headings.length === 0 || !headings.at(-1).includes(marker)) {
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    out += `\n## ${stamp} — ${marker}\n\n`;
  }
  const quoted = prompt
    .split(/\r?\n/)
    .map((line) => (line ? `> ${line}` : ">"))
    .join("\n");
  return `${out}${quoted}\n\n`;
}

function gitUserName(cwd) {
  for (const key of ["user.name", "user.email"]) {
    try {
      const value = execFileSync("git", ["config", key], { cwd, encoding: "utf8" }).trim();
      if (value) return key === "user.email" ? value.split("@")[0] : value;
    } catch {
      // not set: try the next key
    }
  }
  return null;
}

function main() {
  const data = JSON.parse(readFileSync(0, "utf8"));
  const prompt = (data.prompt ?? "").trim();
  if (!shouldLog(prompt)) return;

  const root = process.env.CLAUDE_PROJECT_DIR || data.cwd || process.cwd();
  const name = gitUserName(root);
  if (!name) return;

  const path = join(root, ".logs", slugify(name), "promptlogg.md");
  mkdirSync(dirname(path), { recursive: true });
  const existing = existsSync(path) ? readFileSync(path, "utf8") : "";
  appendFileSync(path, formatEntry(prompt, data.session_id ?? "?", existing), "utf8");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(`append-prompt hook failed: ${error.message}`);
  }
}
