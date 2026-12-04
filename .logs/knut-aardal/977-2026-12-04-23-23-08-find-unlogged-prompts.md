# find-unlogged-prompts

## 2026-12-04 kl. 23:23 — Knut Aardal

### Task
Create a new branch for documenting prompts. Then find every verbatim prompt Knut has written in the flexpt project that is not quoted in `.logs/`, using what is stored on this machine.

### Prompts
> opprett en ny branch

> [valgte: «dokumentere prompts»]

> [first attempt rejected: Claude started with `cd ~/.claude/projects && ls …`, and the user stopped it]

> jeg ønsker å finne alle ordrette prompts jeg har skrevet i forbindelse med flexpt-prosjektet
>     som ikke er logget i .logs. Kan du finne dette på maskinen min?

> lage en ryddet versjon av rapporten i repoet, under flexpt, du kan lage en ny folder som heter ".prompts", med en underfolder som heter "knut-aardal". Versjonen skal lages uten promptene som ikke gjelder flexpt

> kan du endre navn fra unnlegged-prompts til prompts?

> kan du endre navn fra unlogged-prompts til prompts?

> Kan du fra nå av legge til alle prompts som skrives i prompts.md?

> Jeg vil at du også skal inkludere "/clear"

> Jeg vil at prompts.md oggå pushes til git slik at emilie og caroline kan se innholdet? bør jeg da flytte dokumentet inn i en anne folder, feks under .docs, eller er ikke det nødvendig?

> flett PR-en og git pull

> jobber du fortsatt?

> ja, flett nå

### Plan
- Branch `docs/document-prompts` from the updated `origin/main` (PR #86 was already merged). Remove its upstream so a plain `git push` cannot go to `main`.
- Sources on the machine: Claude Code transcripts in `~/.claude/projects/C--Users-Knut-sttveitAardal-IBE160-flexpt/*.jsonl`, and `~/.claude/history.jsonl` (every typed prompt, with project path and pasted content).
- A Python script (in the session scratchpad, `prompts.py`) extracts the user messages. It skips tool results, meta messages and `/clear`-type commands, deduplicates across both sources, and normalises the text. It then compares each prompt with all `.logs/**/*.md` text from every user.

### Result
- 228 flexpt prompts found, 132 of them not quoted in `.logs/`, across 28 sessions. By month: Sep 8, Oct 30, Nov 88, Dec 6.
- After 2026-11-30 (when verbatim prompts entered the skill), almost everything is logged. The few misses are small, for example "skriv på norks" and "bør jeg nå cleare før jeg fortsetter med 2b?".
- The oldest remaining transcript is from 2026-11-09. Claude Code deletes transcripts after 30 days, so for September and October only `history.jsonl` remains: typed text and pasted content, but no answers.
- No flexpt prompts are stored in the other project folders or in the Claude desktop app. Claude.ai chats are stored in the cloud, not on the machine.
- Some sessions started in the flexpt folder are not about flexpt, such as the statusline setup on 2026-09-07 and cloning `i-dont-git-it` on 2026-10-11.
- Cleaned report in the repo: `.prompts/knut-aardal/prompts.md` (`10073ea`, renamed from `unlogged-prompts.md` in `4b8a760`), with 118 prompts across 25 sessions (2026-09-17 to 2026-12-04). It says which sources and method were used. Removed as unrelated to flexpt: the statusline session, Claude login (4 prompts), the `i-dont-git-it` clone (2), stray `clear`/`/cler`, and this session (logged here). This log is left out of the comparison, because it quotes unlogged prompts as examples.
- `.docs/sensorveiledning-sporbarhet.md`, row «Lagrede prompts og KI-økter»: notes Knut's file. Only Emilie remains (`1bd1be3`).
- Automatic prompt log: a local `UserPromptSubmit` hook (`.claude/settings.local.json` and `.claude/hooks/append-prompt.py`, both git-ignored) appends every new prompt to `prompts.md` under a `## <time> — session` heading per session, quoted verbatim. Session commands such as `/clear` are skipped. Tested on a scratch copy, including multi-line prompts and æøå; the first run garbled æøå until stdin was read as UTF-8. The file intro now describes both parts (`80f46cd`). The hook only writes the file and does not commit it.
- Correction from Knut: `/clear` should be logged too. It is removed from the hook's skip list, so only commands like `/exit` and `/model` are skipped, and the file intro is updated. The hook was already live in this session. Its first automatic entry was the `/clear` request itself.
- Location question: `.prompts/` is not git-ignored, so the file can stay where it is. Moving it under `.docs/` is not needed. The branch `docs/document-prompts` is pushed with a PR to `main` so Emilie and Caroline can see it: [PR #87](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/87).
- CI failed on `npm run format:check`: Prettier wanted to reformat `prompts.md`. `.prompts/` is now in `.prettierignore`, like `.logs/` and `.docs/`. The file is verbatim text and the hook keeps appending to it, so it would fail again otherwise. `npx prettier --check .` passes locally.
- Knut had already merged PR #87 on GitHub (23:43, `eda6fc9`) before the Prettier fix was pushed. The fix, the latest prompts and this log went in a follow-up PR from `docs/prettier-ignore-prompts`: [PR #88](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/88). All checks were green (lint/format/tests, Playwright, docker compose, Vercel). It was merged (`59f0a1e`) and `git pull` was run on `main`.
- Hook bug: a background-task notification from the harness was submitted like a prompt, and the hook logged it. The entry is removed from `prompts.md`, and the hook now skips text that starts with `<task-notification`, `<system-reminder` or `[SYSTEM NOTIFICATION`. Tested on a scratch copy.
- These last log lines and the newest prompts are committed on the branch `docs/prompt-log-2026-12-04`, so `main` stays equal to `origin/main`. When Knut said "ja, flett nå", the branch was pushed and its PR was merged without waiting for CI (Markdown only), followed by `git pull` on `main`.

### Open points
- The 2026-11-09 transcripts are deleted by Claude Code's 30-day cleanup around 2026-12-09. Export them, or raise `cleanupPeriodDays`, before then.
