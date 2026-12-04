---
title: 'Story 2.7: The 8-week strength program'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: 'f97a9d75f9949169f4f166611f725d2c7d854acf'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A strength program never ends. R13 says the user should be asked about a new program after 8 weeks, so training stays varied.

**Approach:** In week 9 of a strength program (AD-13 week number), Uke shows the `program-card` in place of the new-week banner until the user answers. «Ja, nytt program» starts a new program from today with the same focus and sessions, new exercises where the library has alternatives, and logged loads carried over. «Fortsett med dette» keeps the program. The answer is stored on the old program (AD-7).

## Boundaries & Constraints

**Always:**
- The card shows only for a strength program, only in week 9 (`programWeek(now, startedOn) === 9`), and only while the program has no answer.
- From week 10 on there is no card and no question. An unanswered program simply continues (R13: no answer keeps it).
- In week 9 of a strength program the card replaces the banner for the whole week, also after «Fortsett med dette». Running never gets the card (R14).
- The card text is «8 uker unnagjort! Vil du ha et nytt program?». It has `button-primary` «Ja, nytt program» and `button-secondary` «Fortsett med dette», `role="note"` with the name «Nytt program», and no close button. It is styled with surface, a 2 px accent border, `rounded-lg` and padding 5.
- A migration adds `program.renewal_answer text null` with a check constraint (`'new'`, `'continue'`). It is set once with `UPDATE … WHERE renewal_answer IS NULL`, so choosing twice, or in two tabs, gives one answer and at most one new program (NFR9).
- «Ja, nytt program» calls a pure engine function `generateRenewedWeek({ profile, exercises, previousExerciseIds, loads, programStart: today, today })`. Each slot prefers a library exercise that the old program's latest week did not use. If there is none, the old one is kept. The order is deterministic. `loads: { exerciseId, loadKg }[]` (plain data, always empty until Epic 3) sets `load` on the exercises that are kept. `PlannedExercise.load` becomes `number | null`.
- The new program reuses `startProgram` from Story 2.6: the old program gets `is_current = false`, and the new program starts from today with a first week from today (AD-13) and week count 1. The profile is unchanged.
- The action takes the user id only from the session, validates the answer with Zod (`new` | `continue`), and goes to Uke.
- Bokmål, design tokens, WCAG 2.2 AA in both themes, 320 px.

**Never:**
- No change to the profile.
- No card for running.
- No progression rules.
- No question in week 10 and later.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Week 9, strength | program started 8 weeks before this Monday, no answer | card, no banner | N/A |
| Week 8 / week 10 | strength | banner, no card | N/A |
| Running, week 9+ | running program | banner, never a card | N/A |
| «Ja, nytt program» on Wednesday | week 9 | old program `new` + not current; new program from Wed with new exercises; Uke shows its first week, no card, no banner | N/A |
| «Fortsett med dette» | week 9 | `continue` stored, same week, card gone, no banner | N/A |
| Double choice / two tabs | two posts | one answer, at most one new program | second post does nothing and goes to Uke |
| Invalid answer | `"maybe"` | nothing stored | plain-text message |
| Home user | few alternatives | exercises without an alternative are kept | N/A |

</frozen-after-approval>

## Code Map

- `src/shared/engine/plan.ts` -- `fillSlots` and `candidates` pick exercises. Add an `avoid` preference and `generateRenewedWeek`, and widen `PlannedExercise.load`. `generateNextWeek` maps `load: null`, which must stay valid.
- `src/shared/lib/dates.ts` `programWeek(moment, programStart)` -- week number from 1.
- `src/shared/db/schema/plan.ts` `program` -- add `renewalAnswer`. Migration with `DATABASE_URL=postgres://x@localhost/x npm run db:generate` (generate does not connect).
- `src/features/plan/replan.ts` `startProgram` -- reuse (export it within the slice). `week.ts` `getCurrentWeek`/`CurrentWeek` -- add `programCard: boolean`; `isNewWeek` becomes false when the card applies. `previousWeek`/`toPlannedSession` -- read the latest week's exercise ids.
- `src/features/plan/actions.ts` (welcome hint action as the model) -- add `chooseProgramAction`. `components/week-view.tsx` -- card before the counter. New `src/shared/ui/program-card.tsx` (like `banner.tsx`, with two buttons in a form).
- `tests/engine/plan.test.ts`, `tests/integration/plan.test.ts` (injected dates), `tests/integration/account-deletion.test.ts` (no new table, nothing to add), `tests/e2e/uke.spec.ts` (no card in week 1).
- UX: `DESIGN.md` L425 program-card, `EXPERIENCE.md` L131, L171, L265.

## Tasks & Acceptance

**Execution:**
- [x] `src/shared/engine/plan.ts` + tests -- `generateRenewedWeek`: new exercises where there are alternatives, kept where there are none (home), loads carried for kept exercises, deterministic -- AC 3
- [x] `src/shared/db/schema/plan.ts` + migration `0004_*` -- `renewal_answer` -- AC 2
- [x] `src/features/plan/` -- `programCard` in `getCurrentWeek`, `chooseProgram(userId, answer, now)` + action -- AC 1, 2
- [x] `tests/integration/plan.test.ts` -- week 8/9/10 trigger, running none, new, continue, double choice, invalid -- AC 1, 2
- [x] `src/shared/ui/program-card.tsx`, `week-view.tsx` -- card -- AC 1
- [x] `tests/e2e/uke.spec.ts` -- no card for a new demo user; axe unchanged -- AC 1
- [x] README (migration note), `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given a strength user in week 9 without an answer, when Uke renders, then the card shows above the counter with both buttons and no close button, and the banner does not show
- Given the card, when the user chooses, then the answer is stored once, «Ja, nytt program» makes one new current program from today, and Uke shows no card afterwards
- Given the same input, when `generateRenewedWeek` runs, then it returns the same week, swaps every exercise that has an alternative where the user trains, and keeps the rest with their loads

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Commits: motoren `42aae01`, migreringen `08ad34e`, valget `bd5c553` og kortet `f1084e6`.
- Migreringen `0004_program_renewal_answer` ble generert med `drizzle-kit generate` uten database (en dummy-`DATABASE_URL`). Den må kjøres mot Supabase før deploy (står i README).
- `isRenewalWeek` og `RENEWAL_WEEK` ligger i `features/plan/view.ts`, så `week.ts` og `renewal.ts` ikke importerer hverandre. `PROGRAM_WEEKS = 8` er en navngitt konstant i motoren.
- Handlingen er en `useActionState`-handling med to submit-knapper i ett skjema. Et ugyldig svar gir en melding i ren tekst i kortet, og et gyldig svar ender alltid på Uke, også når det ikke lagres (andre trykk).
- Det ekte biblioteket har minst to hjemmeøvelser per mønster, så «beholdt fordi alternativ mangler» er testet med et redusert bibliotek som vanlige data.
- Lokalt: lint, typesjekk, format, `next build` og 198 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

- 2026-12-04: «loads carried over» virket bare for beholdte øvelser, og biblioteket har alltid et alternativ for vektøvelser. Teamet valgte vektveiledning i stedet (alternativ C): en ny vektøvelse får `guide` med den gamle øvelsen i samme mønster og siste løftede vekt, vist på øvelseskortet til den er logget. Se [spec-2-7b-r13-load-guidance.md](spec-2-7b-r13-load-guidance.md). Den frosne blokken over er ikke endret.

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Første versjon av testen «beholder øvelsen hjemme» var alltid sann | medium | Sjekken `gymAlternatives > 0` er sann for alle mønstre | patch: testen bruker et redusert bibliotek og krever nøyaktig én beholdt øvelse med belastning |
| Første versjon av handlingen ignorerte et ugyldig svar uten melding, i strid med matrisen | medium | `chooseProgramAction` returnerte uten tekst | patch: `useActionState` og melding i ren tekst |
| Syklisk import mellom `week.ts` og `renewal.ts` | low | `week.ts` trengte `isRenewalWeek` | patch: flyttet til `view.ts` |
| Kortet i uke 9 kan ikke testes i E2E fordi serverklokka ikke kan flyttes | low | Playwright bruker ekte tid | rejected: integrasjonstestene med injiserte datoer dekker uke 8, 9 og 10 |
| Migreringen er ikke kjørt mot Supabase | high | Uke vil feile i den publiserte appen etter merge til migreringen er kjørt | defer: manuell oppgave, står i README, PR og issues.md |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
