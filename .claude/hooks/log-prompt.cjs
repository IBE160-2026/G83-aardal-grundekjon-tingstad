// UserPromptSubmit-hook: arkiverer hver prompt i .logs/<bruker>/prompt.md
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

let input = "";
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  try {
    const data = JSON.parse(input || "{}");
    const prompt = (data.prompt || "").trim();
    if (!prompt) return;
    const root = data.cwd || process.cwd();

    let name = "ukjent";
    try {
      name = execSync("git config user.name", { cwd: root }).toString().trim() || name;
    } catch {}
    const slug = name
      .toLowerCase()
      .replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "a")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    const dir = path.join(root, ".logs", slug);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, "prompt.md");
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, `# Prompter – ${name}\n\nArkiveres automatisk av UserPromptSubmit-hooken i \`.claude/hooks/log-prompt.cjs\`.\n`);
    }
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const ts = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const session = (data.session_id || "").slice(0, 8);
    fs.appendFileSync(file, `\n## ${ts} · økt ${session}\n\n${prompt}\n`);
  } catch {
    // Hooken skal aldri blokkere prompten
  }
});
