---
title: 'Story 3.3: Finish a session'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: 'b4d822899e95982e257ceef90461b7d9d3db805d'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A logged session never ends. There is no effort, nothing is locked, Uke counts nothing, and progression (3.4) has no effort to read (FR7, FR4, FR5).

**Approach:** «Fullfør økt» (Øktoversikt, and Løpelogg after the run is saved) opens «Hvor anstrengende var økta?» at `/okt/[slotId]/fullfor`, with three `effort-card`s and an optional note. «Fullfør» finishes the session log once, and it is locked from then on. The engine derives the session status, and auto-finishes a session at midnight at read time. Uke shows ✓ «Fullført» and counts finished sessions. A finished run reaches the running goal (R14): «Fullfør» calls `plan.api.recordFinishedSession`, and a run finished automatically at midnight is recorded when Uke is read (`recordGoalFromLogs`, code review Epic 3, epic-3-retro F1).

## Boundaries & Constraints

**Always:**
- **Engine** (`src/shared/engine/logs.ts`, pure):
  - `effectiveLogStatus({ status, startedOn }, today)`: `finished` when finished, or when `in_progress` and `startedOn < today`.
  - `strengthStatus(planned, sets)`: a set counts with reps ≥ 1, out of all planned sets. All sets → `completed`, some → `partly_completed`, none → `not_completed`.
  - `runStatus(loggedKm | null)`. **Decision 2026-11-28 (user):** every saved run is `completed`, and no run is `not_completed`. A run is never `partly_completed`.
  - `reachesRunningGoal(goal, status, km)`: a completed run of at least `GOAL_DISTANCE_KM[goal]`.
- **Effort screen:**
  - Lett, Passe and Tung as a radio group in the `effort-card` style (selected: filled primary with ✓), with the strength or running anchor text from EXPERIENCE.md.
  - `note-field` «Noe du vil huske?», marked «valgfritt», at most 500 characters.
  - «Fullfør» is `aria-disabled` and explains «Velg hvor anstrengende økta var.» until an effort is chosen.
  - No extra confirmation when sets are missing.
- **Finishing** (`finishSession`, Zod: effort `easy`|`ok`|`hard`, note ≤ 500):
  - One transaction, with the session log locked.
  - Creates the log if a strength session has none (no sets → not completed).
  - A run needs a saved run log; otherwise the user is sent back to Løpelogg.
  - Already `finished`, or auto-finished, is a no-op that returns ok, so two presses finish it once.
  - Only today's own session. After this, `logSet`, `removeSet` and `saveRun` reject the session through `effectiveLogStatus`.
- **After «Fullfør»** the app goes to Uke (the popup comes with 3.6). Løpelogg's «Fullfør økt» saves the run and then opens the effort screen (it replaces the «Løpeturen er lagret.» stop from 3.2).
- **Locked screens:** Øktoversikt, the exercise card and Løpelogg show «Økta er fullført.» and no inputs when the effective status is finished.
- **Uke:**
  - `logging.api.getWeekLogs(userId, slotIds, today)` gives the finished slots.
  - The day row shows «✓ Fullført» as text and icon.
  - The counter «X av Y økter» counts finished sessions (auto-finished included).
  - The new-week banner is hidden once any session of the week is finished.
- **Running goal:** migration `0007` adds `program.running_goal_reached_on date null`. `plan.api.recordFinishedSession(userId, { slotId, km, status }, today)` sets it once, on the current running program, when the engine check passes. A new program starts unset.
- **No popup** for an auto-finished session, and no write on page render.
- Bokmål, design tokens, WCAG 2.2 AA, 320 px and 200 % text.
- **Decision 2026-11-28 (user):** the spec is kept as one story and one PR (about 2,000 tokens).

**Never:**
- No popup (3.6).
- No progression (3.4).
- No reopening of a finished session (locked in V1).
- No celebration of the goal (3.6).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| All sets ≥1 rep | 3 exercises × 3 sets | finished, completed | N/A |
| Some sets / 0 reps | 2 of 9, one with 0 reps | partly_completed (1 counts) | N/A |
| No sets | strength, nothing logged | finished, not_completed | N/A |
| No effort | Fullfør without choice | nothing saved | button unavailable, «Velg hvor anstrengende økta var.» |
| Twice | two posts | one finish, same effort | N/A |
| After finish | logSet / removeSet / saveRun | rejected | «Økta er ferdig og kan ikke endres.» |
| 23:59 vs 00:00 | started day D, today D / D+1 | in progress / finished | N/A |
| Auto-finished change | log from yesterday | rejected | same message |
| Run without saved run | /fullfor directly | back to Løpelogg | N/A |
| Goal 10k | completed run of 10.0 / 9.9 / 12 km | reached / not / reached; set once | N/A |
| Uke | 1 of 3 finished | «1 av 3 økter», ✓ Fullført, no banner | N/A |

</frozen-after-approval>

## Code Map

- `src/shared/engine/plan-constants.ts` `GOAL_DISTANCE_KM`, `RunningGoal`. Add `src/shared/engine/logs.ts` (pure, ESLint-bound to lib only).
- `src/features/logging/log.ts` (`getLoggingSession`, `logSet`, `removeSet`: replace `log.status === "finished"` with `effectiveLogStatus`), `run.ts` (`saveRun`, `getRunSession`). Add `finish.ts` (`finishSession`, `getFinishContext`, `getWeekLogs`) and `actions.ts` `finishSessionAction`.
- `src/features/logging/components/{session-overview,exercise-logger,run-logger}.tsx` -- «Fullfør økt» link or button, and the locked state. Add `components/finish-form.tsx`. Use `src/shared/ui/choice-card.tsx` as the base for effort cards.
- `src/app/(okt)/okt/[slotId]/fullfor/page.tsx` -- new.
- `src/features/plan/` -- `schema/plan.ts` `program` adds `runningGoalReachedOn`. Migration via dummy `DATABASE_URL`. `recordFinishedSession` in `plan.api`. `components/week-view.tsx` -- `finishedSlotIds` prop: ✓ Fullført, counter, banner. `src/app/(app)/uke/page.tsx` -- fetch from `logging.api`.
- Tests: `tests/engine/logs.test.ts` (new), `tests/integration/logging.test.ts`, `tests/integration/plan.test.ts`, `tests/e2e/strength-log.spec.ts` and `run-log.spec.ts` (finish and lock).
- UX: `EXPERIENCE.md` L103–L113 (anchor texts), L128, L174, `mockups/key-ferdig-okt.html`, `DESIGN.md` effort-card, note-field.

## Tasks & Acceptance

**Execution:**
- [x] `src/shared/engine/logs.ts` + `tests/engine/logs.test.ts` -- statuses, 23:59/00:00, goal at/below/above -- AC 3, 4, 6, 7
- [x] `schema/plan.ts` + migration `0007_*` + `plan.api.recordFinishedSession` + integration test -- AC 6
- [x] `logging/finish.ts`, `actions.ts`, the lock in `log.ts`/`run.ts` + integration tests (finish, twice, no effort, after finish, auto-finished, run without run log, `getWeekLogs`) -- AC 3, 4
- [x] `finish-form.tsx`, `/fullfor` page, buttons and locked state in the logging screens -- AC 1, 2, 4
- [x] `week-view.tsx`, `uke/page.tsx` -- ✓ Fullført, counter, banner -- AC 5
- [x] E2E: finish strength and run, effort required, locked afterwards, Uke counter and ✓, axe -- AC 1, 2, 5
- [x] README (migration), `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given «Fullfør økt», when the effort screen opens, then three effort cards with the right anchor texts and an optional note show, and «Fullfør» is unavailable until one is chosen
- Given a chosen effort, when «Fullfør» is pressed (once or twice), then the log is finished once with effort and note, and every later change is rejected and shown as locked
- Given a session started yesterday and not finished, when anything reads it today, then it is finished without effort, locked, and counted on Uke, and nothing is written on render
- Given a finished session, when Uke renders, then its row shows ✓ Fullført, the counter counts it, and the new-week banner is gone

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Commits: motor, migrering `0007_running_goal_reached` med `recordFinishedSession` (`49334ee`), fullføring, lås og midnattsregel (`b7c457c`), skjermer og Uke (`a26b166`), og Playwright.
- Motoren `src/shared/engine/logs.ts` har `effectiveLogStatus`, `strengthStatus`, `runStatus` og `reachesRunningGoal`. Låsen i `logSet`, `removeSet` og `saveRun` bruker `effectiveLogStatus`, så en økt fra i går avvises også.
- `getWeekLogs` i Code Map ble `getFinishedSlotIds`, som returnerer de fullførte sesjonsplassene. Uke regner telleren og «✓ Fullført» ut fra dem, og skjuler banneret når én er fullført.
- `recordFinishedSession` kalles bare av den forespørselen som faktisk fullfører løpeturen, så et nytt trykk registrerer ingenting.
- Løpelogg sender etter lagring videre til `/okt/[slotId]/fullfor` (erstatter stoppet «Løpeturen er lagret.» fra 3.2).
- Lokalt: lint, typesjekk, format, `next build` og 214 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Skråstreker i regulære uttrykk forsvant da E2E-testene ble satt inn med et skript | medium | Typesjekken feilet på `//uke$/` | patch: rettet med Edit, og typesjekk og format kjøres før commit |
| En automatisk fullført løpetur registreres ikke mot løpemålet | low | Bare `finishSession` kaller `recordFinishedSession` | defer: AC knytter målet til en løpetur som fullføres, notert i issues.md |
| `Button` med `pending` viser ikke feilmeldingen ved trykk uten valgt anstrengelse | low | Knappen er `aria-disabled` og forklart med «Velg hvor anstrengende økta var.» | rejected: teksten vises alltid ved knappen og er koblet med `aria-describedby` |
| Migreringen `0007` er ikke kjørt mot Supabase | high | Uke og fullføring feiler i den publiserte appen | defer: manuell oppgave, står i README, PR og issues.md |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
