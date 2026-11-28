---
title: 'Story 3.1: Log a strength session'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '49277e3a2e7a0a8900ca4b682582753490582f5e'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The plan shows what to lift, but the user cannot record what they actually did, so nothing downstream (finish, progression, history) has data (FR5, FR7).

**Approach:** The `logging` slice gets `session_log` and `set_log` (a migration). Today's strength session opens Øktoversikt (`/okt/[slotId]`, no tab bar), which lists the exercises with their status. Each exercise opens an `exercise-card` (`/okt/[slotId]/[exerciseId]`) with steppers and «Logg sett». Every set is saved on the server at once, so the session restores from the database.

## Boundaries & Constraints

**Always:**
- **Tables:**
  - `session_log(id, user_id, session_slot_id unique, status 'in_progress'|'finished', effort null, note null, started_on date, created_at)`
  - `set_log(id, user_id, session_log_id, exercise_id, set_number, load_kg null, reps, created_at)` with unique (session_log, exercise, set_number)
  - Both have `ON DELETE CASCADE` from user, and set_log also from session_log. The slot FK cascades too. The deletion test covers both tables.
- **The first logged set** creates the session log `in_progress` (insert `ON CONFLICT DO NOTHING`).
- **Logging a set** is idempotent: the client sends the set number. The same (exercise, set number) with the same values returns the existing row, and different values update it (that is how a set is edited).
- **Removing a set** deletes it, and the later sets of that exercise move down one number in the same transaction. A finished session log rejects every change.
- **Validation (Zod, server):** load 0–500 kg in 0.5 steps, reps an integer from 0 to 100, and a set number from 1 up to the planned sets. A bodyweight exercise takes reps only (load must be absent). Messages are «Vekt kan ikke være negativt.», «Reps kan ikke være negativt.», «Skriv et tall.» and «Reps må være et helt tall.». The client shows the same messages under the field with `aria-describedby`.
- **Only the user's own slot can be logged.** Content (exercises, sets, reps) comes from the slot's current version through `plan.api`, and logging never changes the plan.
- **Status per exercise:** «○ Ikke startet», «◐ N av M sett», «✓ Ferdig» when all planned sets are logged. Icon and text, never colour alone.
- **After the last set of an exercise** the app goes to the next unfinished exercise in list order (wrapping), else to Øktoversikt. «Sett N logget. Neste!» is announced (`role="status"`).
- **One-time hint** on the card when the user has never logged that exercise: «Velg en vekt du kan løfte kontrollert. Neste gang foreslår vi en vekt til deg.».
- **Save error:** «Kunne ikke lagre settet. Prøv igjen.», and the stepper values stay.
- **Stepper (shared UI):** − value + on one line with 56 px buttons, the value field shrinks first, direct typing (decimal comma or point), steps of 0.5 kg and 1 rep, and labels like «Øk vekt med 0,5 kilo» / «Reduser reps med 1».
- **The `/okt` routes** have their own layout without a tab bar, behind the same sign-in and profile checks, and are added to the proxy matcher.
- Bokmål, design tokens, WCAG 2.2 AA, 320 px and 200 % text.
- **Decision 2026-11-28 (user): only today's session** (Europe/Oslo) can be logged. `/okt/[slotId]` for a session on another day sends the user to the read-only `/uke/[slotId]`, and the server rejects a set for a slot that is not dated today. Uke links today's strength session to `/okt`.
- **Decision 2026-11-28 (user): coming back.** The URL carries the session and exercise, so reopening restores them from the database. While today's session log is `in_progress`, Uke's today row says «Fortsett økta». Uke never redirects on its own.
- **Decision 2026-11-28 (user): starting load.** The load field starts empty the first time an exercise is logged in a session, and «Logg sett» asks for a load (`Skriv en vekt.`). Later sets in the session start at the previous set's load and reps. Reps otherwise start at the planned reps.
- **Decision 2026-11-28 (user):** the spec is kept as one story and one PR (about 2,000 tokens).

**Never:**
- No «Fullfør økt», effort or note (Story 3.3).
- No run logging (3.2).
- No previous or recommended load (3.5).
- No progression (3.4).
- No counter change on Uke (3.3 counts finished sessions).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First set | no session log | log `in_progress`, set 1 stored, status ◐ 1 av 3 | N/A |
| Same post twice | set 2 twice | one row | N/A |
| Edit | set 2 with new reps | row updated | N/A |
| Remove | ✕ on set 1 of 3 | sets 2, 3 become 1, 2 | N/A |
| 0 reps | reps 0 | stored | N/A |
| Negative / text | reps -1, load «abc» | nothing stored | message under the field, server rejects |
| Bodyweight | push-up with load | rejected; reps only accepted | «Skriv ingen vekt for kroppsvektøvelser.» |
| Last set | 3 av 3 | next unfinished exercise, or overview | N/A |
| Other user's slot / unknown exercise | | not found | `notFound()` / rejected |
| Reload | in progress | same exercise, next set from the database | N/A |
| Server error | save fails | message, values kept | «Kunne ikke lagre settet. Prøv igjen.» |

</frozen-after-approval>

## Code Map

- `src/features/logging/api.ts` -- empty slice. ESLint lets logging import only `plan.api`.
- `src/features/plan/week.ts` `getSession`/`SessionDetail` -- slot content. Add a `plan.api` query that returns exercise ids, planned sets and reps, bodyweight and names for a user's slot (`getLoggableSession`).
- `src/shared/db/schema/` -- add `logging.ts` and export it in `index.ts`. Migration via `DATABASE_URL=postgres://x:x@localhost:5432/x npx drizzle-kit generate --name logging_tables`.
- `src/app/(app)/layout.tsx` -- the shell with the tab bar. Make a new group `src/app/(okt)/layout.tsx` with the same checks and no tab bar. `src/proxy.ts` -- matcher `/okt/:path*`.
- `src/features/plan/components/week-view.tsx` `DayRow` -- today's strength session links to `/okt/[slotId]`.
- `src/shared/ui/{button,input-field,dialog}.tsx`, `src/features/profile/components/profile-edit-form.tsx` -- client form style with `useTransition` and a pending ref. Add `src/shared/ui/stepper.tsx`.
- `src/features/plan/hints.ts` / `user_hint` -- the one-time hint can be derived from `set_log` (has the user logged this exercise before), so no new hint row is needed.
- `tests/integration/account-deletion.test.ts` L89-L120 -- `USER_OWNED_TABLES` and `signedInUser`. `tests/integration/plan.test.ts` -- harness. `tests/e2e/uke.spec.ts` `startDemo`.
- UX: `DESIGN.md` L118-L160 (stepper, exercise-card, exercise-row), `mockups/key-oktoversikt.html`, `key-ovelseslogg.html`, `EXPERIENCE.md` (Øktoversikt, Øvelseslogg).

## Tasks & Acceptance

**Execution:**
- [x] `src/shared/db/schema/logging.ts` + migration `0005_*` + deletion test -- AC 1
- [x] `src/features/plan/` `getLoggableSession` -- slot content for logging -- AC 2
- [x] `src/features/logging/` -- Zod schemas, `logSet`, `removeSet`, `getSessionProgress` (statuses, next set, next exercise, first-time flag), actions -- AC 3–6
- [x] `tests/integration/logging.test.ts` -- first set, idempotent, edit, remove and renumber, 0 reps, invalid, bodyweight, finished rejects, other user, reload -- AC 1, 3–6
- [x] `src/shared/ui/stepper.tsx`, `src/app/(okt)/…`, Øktoversikt, exercise card, Uke link -- AC 2–5
- [x] `tests/e2e/strength-log.spec.ts` -- demo A logs a full session (when today has one; otherwise a test week via the integration API), keyboard, 200 %, axe -- AC 2–5
- [x] README (migration), `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given the migration, when applied, then both tables exist with the unique keys and cascades, and the deletion test fails if one is not covered
- Given today's strength session, when opened, then Øktoversikt lists every exercise with its status, any can be opened, and there is no tab bar
- Given the exercise card, when a set is logged, then it is stored once on the server, announced, and the card moves on after the last set
- Given invalid input, then the field shows the message, linked to it, and the server stores nothing
- Given a reload during a session, then the same exercise opens at the next unlogged set

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Commits: `520fdd4` (tabeller, migrering `0005_logging_tables` og slettetest), `c0f2b5d` (logging-logikk og tester), `87d6760` (Øktoversikt, øvelseskort, stepper og Uke-lenke), `af2a08e` (Playwright) og `3855420` (Uke-test som nå åpner en senere økt).
- `plan.api.getSession` har fått `exerciseId` per øvelse, i stedet for en ny funksjon (`getLoggableSession` i Code Map).
- Validering og fremdrift er rene funksjoner (`validation.ts`, `progress.ts`), så øvelseskortet viser de samme meldingene som serveren.
- Omnummerering etter fjerning skjer i to steg (negative tall først), fordi den unike nøkkelen sjekkes rad for rad.
- Når kortet går videre, får neste side `?logget=N`, så kunngjøringen «Sett N logget. Neste!» ikke forsvinner med sideskiftet. En endring av et loggført sett går aldri videre av seg selv.
- E2E logger en hel økt med demoprofil A (tirsdag og torsdag) eller B (mandag, tirsdag, torsdag, fredag og lørdag). Onsdag og søndag har ingen demoprofil styrkeøkt, og da hoppes E2E-testen over. Integrasjonstestene dekker alle dager med injiserte datoer.
- Lokalt: lint, typesjekk, format, `next build` og 204 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Eksisterende E2E «a session opens from Uke» ville feilet tirsdag og torsdag, fordi dagens økt nå åpner logging | medium | Testen klikket første Fullkropp-lenke | patch `3855420`: åpner en senere økt fra planen |
| Første versjon av E2E-løkka ventet på en statusmelding som ikke finnes på oversikten etter siste øvelse | medium | `role=status` finnes bare på kortet | patch: venter på at URL-en eller settnummeret endrer seg |
| Utkastet til `log.ts` hadde ubrukte importer og en meningsløs betingelse | low | `setNumber < … * 0` | patch før commit |
| E2E hoppes over onsdag og søndag | low | Ingen demoprofil har styrkeøkt de dagene | rejected: integrasjonstestene dekker logikken alle dager |
| Migreringen `0005` er ikke kjørt mot Supabase | high | Uke og logging feiler i den publiserte appen etter merge | defer: manuell oppgave, står i README, PR og issues.md |
| Omplanlegging (2.6) kan endre en dagens økt som har logger | medium | `replanFromToday` lager alle økter fra i dag på nytt | defer: åpent punkt for Epic 3 i issues.md (finnes fra før) |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
