---
title: 'Story 3.5 (del 2): demo seed'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: 'f34a871ebe411d41329b949c64bfbd58de3d0438'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A demo user starts with an empty program today. The examiner never sees previous and recommended loads, pace, progression or a filled counter (the last AC of Story 3.5, AD-16).

**Approach:** `startDemo(key, now)` also builds a logged history through the slices' `api.ts`. The program starts last Monday, every session of last week is logged and finished, and this week's sessions before today are logged and finished too. When Uke opens, it shows the progressed week, the counter, «Forrige / Anbefalt» and the pace-line.

## Boundaries & Constraints

**Always:**
- **Only through `api.ts`:** `plan.api.ensureCurrentWeek`, `getCurrentWeek` and `getSession`, plus `logging.api` `logSet`, `saveRun` and `finishSession` (exported from `logging/api.ts`). Every call gets an injected `now` set to the session's day at 10:00 UTC, and the seed never writes a table directly.
- **Program start** is the Monday of the previous week (`weekStart(today) − 7 days`), so week 1 is a full week and this week is week 2, built by progression from the logs (3.4).
- **Strength sessions:** every planned set is logged. The load is the plan's load if there is one, else a fixed demo load (`DEMO_LOAD_KG = 20`), and none for bodyweight exercises. Reps are the planned reps, and the effort is `ok`, so completed exercises increase by R6.
- **Runs:** the planned distance, with time from a fixed demo pace per profile (C 6:30, D 5:30 per km), and effort `ok`.
- **This week:** only sessions dated before today are logged and finished. Today's session is left for the examiner to log, so on a Monday the counter can be 0.
- **Failure:** if any step fails, the demo user is deleted (as today), and the error reaches the action's message.
- **The tests follow** the new demo: a full week from Monday, the counter, Forrige / Anbefalt on today's exercise, and a previous pace on runs. The 2.5 test "banner not in the first week" uses a newly registered user instead of the demo.
- The demo action stays responsive. A demo has at most about 10 sessions, so a few hundred small queries is acceptable, and no loading screen is added.

**Never:**
- No change to the plan rules or the UI.
- No seeding of the coach (Epic 4).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Demo A on Wednesday | sessions Tue/Thu | last week Tue+Thu finished, this week Tue finished, «1 av 2 økter», Thu with 22 kg recommended | N/A |
| Demo C on Wednesday | runs Mon/Wed/Sat | last week 3 runs finished, this week Mon finished, Wed run shows «Sist: 6:30 min/km» | N/A |
| Demo on Monday | | last week finished, counter «0 av N» | N/A |
| Seed fails | db error mid-seed | no demo user left | message as today |

</frozen-after-approval>

## Code Map

- `src/seed/demo.ts` `startDemo` -- add `seedHistory(userId, key, now)` after `saveProfile`, inside the same try/catch that deletes the user on failure. `src/seed/demo-profiles.ts` -- add a demo pace per running profile.
- `src/features/logging/api.ts` -- export `logSet`, `saveRun` and `finishSession`.
- `src/features/plan/api.ts` -- `ensureCurrentWeek`, `getCurrentWeek` and `getSession` already exist. `src/shared/lib/dates.ts` -- `weekStart`, `addDays` and `toOsloDate`.
- **Tests that assume the demo starts today:**
  - `tests/integration/account-deletion.test.ts` L255–L270 (`DEMO_ONLY` → seeded counts with a fixed date).
  - `tests/integration/demo.test.ts`.
  - `tests/e2e/uke.spec.ts` (`expectedWeek` uses `generateFirstWeek` from today; banner test).
  - `tests/e2e/strength-log.spec.ts` (hint and «no Forrige» on the first card; counter «1 av»).
  - `tests/e2e/run-log.spec.ts` (no pace challenge).
  - `tests/e2e/profile-edit.spec.ts`, `demo.spec.ts`, `onboarding.spec.ts`: check them.

## Tasks & Acceptance

**Execution:**
- [x] `logging/api.ts` exports, `seed/demo.ts` + `demo-profiles.ts` -- the seed -- AC 1
- [x] `tests/integration/demo.test.ts` -- demo A and C with a fixed date: finished logs, progressed week, counter, previous loads and paces; failure deletes the user -- AC 1
- [x] `tests/integration/account-deletion.test.ts` -- the seeded demo user deletes everything -- AC 1
- [x] E2E updates (uke, strength-log, run-log, and others as needed) -- AC 1
- [x] README (demo text), `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` (3.5 → review) -- CLAUDE.md

**Acceptance Criteria:**
- Given «Prøv demo» for profiles A–D, when Uke opens, then last week is logged and finished, this week's earlier sessions are finished and counted, today's exercises show «Forrige / Anbefalt», and runs show a previous pace

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Commits: `87f9d36` (seed og integrasjonstester) og `c1058aa` (E2E).
- `src/seed/history.ts` `seedDemoHistory` kalles fra `startDemo` inne i samme try/catch, så en feil sletter demobrukeren. `logging/api.ts` eksporterer nå `logSet`, `removeSet`, `saveRun` og `finishSession`.
- Demo-pace er en konstant i seeden (`DEMO_PACE_SECONDS`) i stedet for i `demo-profiles.ts`, så profilene beholder bare PRD-verdiene.
- E2E: Uke forventer nå en full uke fra mandag, telleren med fullførte økter og «Fullført» på dem. Løpetesten sjekker bare formatet på distansen, fordi den kommer fra progresjon. Bannertesten for uke 1 bruker en nyregistrert bruker. Styrketesten forventer «Forrige» og ingen førstegangshint. Løpetesten forventer utfordringen på rask kort tur.
- Lokalt: lint, typesjekk, format, `next build` og 252 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Mandag viser telleren «0 av N» i demoen | low | Ingen økter før i dag | rejected: besluttet i spec, dagens økt står igjen for sensor |
| «Prøv demo» tar lengre tid (opptil cirka ti økter med sett) | low | Mange små kall | rejected: akseptert i spec, ingen lasteskjerm |
| E2E for styrke og løping hoppes fortsatt over noen ukedager | low | Avhenger av mønsterdagene | rejected: uendret fra 3.1 og 3.2, og integrasjonstestene dekker alle dager |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
