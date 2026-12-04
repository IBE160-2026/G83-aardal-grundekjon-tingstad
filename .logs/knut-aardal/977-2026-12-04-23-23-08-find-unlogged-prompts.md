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
- The report is only in the scratchpad: `C:\Users\KNUTST~1\AppData\Local\Temp\claude\s\944924814700\scratchpad\unlogged-prompts.md`. It is not in the repo yet.

### Open points
- Decide whether to add the unlogged prompts to the repo (and in what form), and remove the non-flexpt prompts first.
- The 2026-11-09 transcripts are deleted by Claude Code's 30-day cleanup around 2026-12-09. Export them, or raise `cleanupPeriodDays`, before then.
