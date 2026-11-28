---
title: 'Story 3.2: Log a run'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '4091ae043f73a0ab1c554204de295e7b06b4e6a9'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A runner sees today's run but cannot record how far and how long they ran. Progression (R7), history and the finished-session popup need that data.

**Approach:** The `logging` slice gets `run_log` (a migration). Today's run on Uke opens Løpelogg at `/okt/[slotId]` (the same route as Øktoversikt, without a tab bar). Løpelogg is one screen with steppers for «Distanse (km)» and «Tid (min:sek)», and «Fullfør økt» saves the run on the server.

## Boundaries & Constraints

**Always:**
- **Table** `run_log(id, user_id, session_log_id unique, distance_km double, duration_seconds integer, created_at)` with cascade from the user and from the session log, and check constraints (distance > 0, duration > 0). The deletion test covers it.
- **«Fullfør økt»** validates the values, creates the session log `in_progress` if there is none (as in 3.1), and inserts or updates the run log in one transaction, so sending it twice stores one run log (NFR9). A finished session log rejects every change. Only today's run (Europe/Oslo) and the user's own slot can be logged.
- **Validation** is a pure function shared with the form, and the server validates again with Zod:
  - Distance: a number with at most one decimal (comma or point), more than 0 and at most 100 km.
  - Time: `m:ss` or `mm:ss` (minutes may exceed 59), seconds 00–59, total from 0:01 to 600:00.
  - Messages: «Distansen må være mer enn 0 km.», «Distansen kan være høyst 100 km.», «Skriv distansen med høyst én desimal.», «Skriv et tall.», «Skriv tiden som min:sek, for eksempel 25:30.», «Tiden må være mer enn 0.», «Tiden kan være høyst 600 minutter.».
- **Stepper:** the shared `Stepper` gets optional `parse`/`format`, so the time stepper steps by 5 s in `m:ss`. Distance steps by 0.1 km. The labels are «Øk distanse med 0,1 km» and «Øk tid med 5 sekunder».
- **Fast short run:** Løpelogg also shows «Denne økta skal kjennes tung. Distansen er fast, så prøv å løpe litt raskere enn sist.» (R7).
- **Save error:** «Kunne ikke lagre økta. Prøv igjen.», and the values stay.
- **Coming back:** Løpelogg shows the saved values from the database. Values that were never saved are not restored (NFR11).
- `/okt/[slotId]` shows Løpelogg for a run and Øktoversikt for strength. Today's run on Uke links to `/okt`, and «Fortsett økta» shows when its log is in progress.
- Bokmål, design tokens, WCAG 2.2 AA, 320 px and 200 % text, keyboard.
- **Decision 2026-11-28 (user): after «Fullfør økt»** the run is saved and Løpelogg stays open with «Løpeturen er lagret.» (`role="status"`). The values can be changed and saved again until Story 3.3 adds the effort screen, which then takes over after the save.
- **Decision 2026-11-28 (user): starting values.** Both fields start empty when nothing is saved. When a run is saved, they show the saved values.

**Never:**
- No effort, note or locking (Story 3.3).
- No pace or «Sist løp du» (3.5).
- No progression (3.4).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Valid run | 5,2 km, 31:05 | run log 5.2 km / 1865 s, session log in progress | N/A |
| Twice | same post twice | one run log | N/A |
| Changed | new values before 3.3 locks | run log updated | N/A |
| Zero / negative distance | 0, -1 | nothing stored | message under Distanse |
| Bad time | «31», «31:75», «abc» | nothing stored | «Skriv tiden som min:sek, for eksempel 25:30.» |
| Too high | 150 km, 700:00 | nothing stored | max message |
| Two decimals | 5,25 | nothing stored | «Skriv distansen med høyst én desimal.» |
| Other day / other user | | rejected | not today / not found |
| Finished log | | rejected | «Økta er ferdig og kan ikke endres.» |
| Server error | | values kept | «Kunne ikke lagre økta. Prøv igjen.» |

</frozen-after-approval>

## Code Map

- `src/shared/db/schema/logging.ts` -- add `runLog`. Migration with `DATABASE_URL=postgres://x:x@localhost:5432/x npx drizzle-kit generate --name run_log`.
- `src/features/logging/log.ts` -- reuse the session-log upsert and lock from `logSet`, and `checkTarget` (extend it to runs). Add `saveRun` and `getRunSession` (planned run plus saved values). `validation.ts` -- add `validateRun`, `parseDuration` and `formatDuration`.
- `src/features/logging/actions.ts` -- `saveRunAction`. `components/run-logger.tsx` -- new.
- `src/shared/ui/stepper.tsx` -- add optional `parse`/`format` props, keeping today's behaviour as the default.
- `src/app/(okt)/okt/[slotId]/page.tsx` -- branch on `kind`. `src/features/plan/components/week-view.tsx` `DayRow` -- today's run links to `/okt`. `getActiveSlotId` already works for runs.
- `plan.api.getSession` -- returns `nameKey` (the run type) and `distanceKm`.
- `tests/integration/logging.test.ts` (harness, `userWithSession`), `account-deletion.test.ts`, `tests/engine/logging.test.ts`, `tests/e2e/strength-log.spec.ts` (demo selection by weekday: C runs Mon/Wed/Sat, D runs Mon/Wed/Fri/Sun).
- UX: `EXPERIENCE.md` Løpelogg (L39, L127), Flow 6, `mockups/key-lopelogging.html`.

## Tasks & Acceptance

**Execution:**
- [x] `schema/logging.ts` + migration `0006_*` + deletion test -- AC 1
- [x] `logging/validation.ts` + `tests/engine/logging.test.ts` -- run validation and time format -- AC 4
- [x] `logging/log.ts`, `actions.ts` + `tests/integration/logging.test.ts` -- save, twice, update, invalid, other day or user, finished, reload -- AC 1, 4, 5, 6
- [x] `stepper.tsx`, `run-logger.tsx`, `/okt` page, Uke link -- AC 2, 3, 5, 6
- [x] `tests/e2e/run-log.spec.ts` -- demo C or D logs a run (skipped on days without a run), errors, reload, 320 px and 200 %, axe -- AC 2–6
- [x] README (migration), `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given the migration, when applied, then `run_log` exists with the unique key and cascades, and the deletion test covers it
- Given today's run, when opened, then Løpelogg shows the two steppers, «Fullfør økt» as the only primary button, no tab bar, and the extra text for a fast short run
- Given valid values, when «Fullfør økt» is pressed, then one run log is stored, and reopening shows the saved values

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Commits: `24b2312` (tabell, migrering `0006_run_log` og slettetest), `677203f` (validering, lagring og tester), `f7eee8b` (Løpelogg, stepper og Uke-lenke) og `2e5c705` (Playwright).
- Løpelogikken ligger i `features/logging/run.ts`, adskilt fra styrkelogikken i `log.ts`.
- `Stepper` har fått valgfri `parseValue`, `formatValue`, `stepLabel` og `inputMode`. Tidsfeltet bruker `inputMode="text"`, fordi talltastaturet på mobil ikke har kolon.
- Dagens rad på Uke lenker nå til `/okt` for alle økter. Uke-testen for løpetur åpner derfor en senere løpetur.
- E2E logger en løpetur med demoprofil C (mandag, onsdag og lørdag) eller D (mandag, onsdag, fredag og søndag). Tirsdag og torsdag hoppes testen over.
- Lokalt: lint, typesjekk, format, `next build` og 207 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Uke-testen «a run shows its type» ville feilet på dager med løpetur i dag, fordi dagens rad nå åpner Løpelogg | medium | Testen klikket første løpelenke | patch: åpner en senere løpetur fra planen |
| Talltastatur uten kolon for tid på mobil | low | `inputMode="numeric"` mangler «:» på iOS | patch: `inputMode="text"` for tid |
| E2E hoppes over tirsdag og torsdag | low | Ingen demoprofil har løpetur de dagene | rejected: integrasjonstestene dekker logikken |
| Migreringen `0006` er ikke kjørt mot Supabase | high | Logging av løpetur feiler i den publiserte appen | defer: manuell oppgave, står i README, PR og issues.md |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
