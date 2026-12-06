# AI session logs and prompt logs

Evidence for grading criterion 1 (traceable AI use: saved prompts and AI sessions). Each group member has one folder:

| Member | Folder | Prompt log |
| --- | --- | --- |
| Caroline Grundekjøn | [`caroline-grundekjon/`](caroline-grundekjon/) | [`promptlogg.md`](caroline-grundekjon/promptlogg.md) |
| Emilie Tingstad | [`emilie-tingstad/`](emilie-tingstad/) | [`promptlogg.md`](emilie-tingstad/promptlogg.md) |
| Knut Aardal | [`knut-aardal/`](knut-aardal/) | [`promptlogg.md`](knut-aardal/promptlogg.md) |

## What is in a folder

- **`NNN-yyyy-mm-dd-HH-MM-SS-<title>.md`**: one session log per task, written by the `sesjonslogg` skill (`.claude/skills/sesjonslogg/`). Each log has Task, Prompts, Plan, Result and Open points. The number counts down, so the newest log sorts first. Logs from before 2026-11-30 summarise the request instead of quoting the prompts (see PR #72).
- **`issues.md`**: the member's open points across all sessions.
- **`promptlogg.md`**: every prompt the member wrote to Claude Code, verbatim and grouped by session. Older prompts were extracted once from Claude Code's local history and transcripts (each file describes its sources). New prompts are appended automatically by the hook below.

The logs and prompt logs are records and are not edited after the fact. Moves and renames are made in their own commits, without content changes, so `git log --follow` shows the full history.

## Turning on the prompt hook

`scripts/append-prompt.mjs` is a Claude Code `UserPromptSubmit` hook. It appends each prompt to `.logs/<your-slug>/promptlogg.md`, where the slug comes from `git config user.name` (æ → ae, ø → o, å → a). Session commands without content (`/exit`, `/model` …) and harness notifications are skipped; `/clear` is kept. The hook never blocks a prompt.

Each member enables it on their own machine in `.claude/settings.local.json` (not in git):

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/scripts/append-prompt.mjs\"",
            "timeout": 10
          }
        ]
      }
    ]
  }
}
```

Then type `/hooks` once, or restart Claude Code. The hook only writes the file: the `sesjonslogg` skill commits `promptlogg.md` together with the session log.

## History of this layout

- 2026-12-05: Caroline's logs from `caroline-grundekj-n/` (the same name written with ø as `-`) moved into `caroline-grundekjon/`, and her two `issues.md` lists merged by appending. Knut's prompt log moved from `.prompts/knut-aardal/prompts.md` to `knut-aardal/promptlogg.md`, the name Caroline already used. Older logs and commit messages may still mention the old paths.
