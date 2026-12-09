# Manual test M1 and screenshots

## 2026-12-06 kl. 20:05 — Knut Aardal

### Oppgave
The group wants to run the manual tests in `manuell-testplan.md`. Explain how to proceed, then how to run M1 (light and dark mode) and how to take screenshots. Claude suggested a Playwright script for the screenshots; the group rejected it and will take them by hand.

### Prompts
> vi ønsker å gjennomføre de manuelle testene. hvordan går vi frem?

> forklar hvordan vi kan gå frem for å teste M1

> Hvordan gjør vi det med screenshots?

> lag playwright-skriptet for skjermbildene

> Jeg angrer. vi vil heller ta disse screenshotene manuelt

### Plan
- Read `.docs/implementation-artifacts/manuell-testplan.md`, `DESIGN.md` and the README demo section.
- Group M1–M10 by what they need (browser only, real devices, local environment, live model, time and production), and suggest a split across the three members.
- M1: walk Uke, økt, Historikk, Coach and Profil in light and then dark with demo profile B, checking against `DESIGN.md`. Bring up the proposal card and the medical reply in Coach.
- Screenshots: DevTools device mode and «Capture screenshot», a fixed device, 7 screens × 2 themes, fixed file names.

### Resultat
- Guidance given in chat. No files in the repo changed.
- **KI-forslag avvist (criterion 1):** Claude suggested and started a Playwright script for the M1 screenshots (`playwright.screenshots.config.ts`, `tests/screenshots/m1.spec.ts`, `npm run screenshots`) in a separate worktree on branch `chore/m1-screenshots`. A run against production failed because creating a demo user took more than 15 s. The user stopped the work and decided the group takes the screenshots by hand. The worktree and the branch are deleted, and nothing was committed or pushed.
- While switching branches, a stash of `promptlogg.md` conflicted with `origin/main`. It was put back unchanged on `docs/sporbarhet-status-update`, and the work moved to a worktree instead.
- The failed test run made up to 4 demo users in production. The app deletes them after 24 hours.
- Found while reading: today (Sunday 6 December) is the evening that M5 needs.

### Åpne punkter
- Take the M1 screenshots by hand: DevTools device mode with one fixed device, 7 screens (Uke, økt, exercise or Løpelogg, done popup, Historikk, Coach with proposal card, Coach with medical reply) × light and dark, saved as e.g. `.docs/implementation-artifacts/screenshots/m1-<screen>-<theme>.png`.
- M5: log a session on a test account on Sunday 6 December and open Uke again on Monday 7 December, otherwise wait a week.
- Reuse an M1 screenshot for the README (open point from story 1.1) and for `[SPØR: skjermbilder av appen?]` in `reflection-report.md`.
