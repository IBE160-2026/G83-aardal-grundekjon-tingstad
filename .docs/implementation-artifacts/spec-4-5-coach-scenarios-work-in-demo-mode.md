---
title: 'Story 4.5: Coach scenarios work in demo mode'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'f13f33298a7f7df85a1f1ed5a9d1fa18c804778f'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
  - '{project-root}/.docs/implementation-artifacts/spec-4-2-the-coach-proposes-a-valid-change.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Only the time-limited session (C9) has a recorded demo reply. The examiner and the team cannot check the other Appendix C scenarios without an API key (NFR1, NFR6).

**Approach:** Add one recording per Appendix C scenario that reaches a provider, test every recording against the Demo provider and the engine with a fixed date, and add an opt-in test that runs the same scenarios against the live model and writes the results to a document.

## Boundaries & Constraints

**Always:**
- **Recordings** in `data/coach-demo/` (keyword rules, reply, changes as intents, no ids or numbers):
  - D away: «Jeg er borte torsdag til søndag» → `exclude_days` thursday–sunday.
  - D two sessions: «Jeg har bare tid til to økter denne uka» → `drop_session` monday and friday (the long run and one more are kept).
  - D out of energy: «Jeg er helt tom for energi i dag» → `reduce_session { reason: energy }`.
  - B gym closed: «Treningssenteret er stengt, jeg må trene hjemme uten utstyr» → `swap_to_bodyweight`.
  - C9 (already recorded).
  - Keywords never match «sliten», «Hei» or the other messages the existing tests send to the Demo provider.
- **`tests/coach/scenarios.test.ts`:** each scenario message → Demo provider → engine on the profile's first week on Monday 23 November 2026, with the expected result from Appendix C: no sessions Thursday–Sunday with at most one moved earlier; two sessions with the long run kept; today's run 25 % shorter; every strength exercise a home exercise with the session count unchanged; C9 one set fewer. The two medical scenarios stay covered by Story 4.4's tests.
- **Live check:** `tests/coach/live-scenarios.test.ts` is skipped unless `COACH_LIVE_SCENARIOS=1` and `ANTHROPIC_API_KEY` are set. It sends each scenario to the Live provider (same request shape as the app), applies the result with the engine, and writes `.docs/implementation-artifacts/coach-live-scenarios.md` with the date, the model id and, per scenario, the changes, the result and whether it matches the recording. The document is committed with a note that it has not been run yet, and how to run it.
- **Playwright:** one more scenario end to end in the demo (D out of energy shows a card).
- README lists the demo messages per profile.

**Never:**
- No new change types and no engine changes.
- No live run in CI or without the team member's own key.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| D away | profile D, Monday | Thu–Sun empty, ≤ 1 moved | N/A |
| D two sessions | profile D, Monday | 2 sessions, long run kept | N/A |
| D energy | profile D, Monday | Monday run 7,5 → 5,6 km | N/A |
| B home | profile B, Monday | all exercises home, 5 sessions | N/A |
| C9 | profile A, Monday | Tuesday one set fewer | N/A |
| Unmatched | «Hei» | demo reply, no changes | N/A |

</frozen-after-approval>

## Code Map

- `data/coach-demo/` -- `c9-time-limited.json` as the pattern; four new files.
- `src/shared/coach-provider/demo.ts` -- import the new files into `DEMO_RECORDINGS` (order: more specific first).
- `src/shared/engine/changes.ts` `applyChanges`, `src/shared/engine/plan.ts` `generateFirstWeek` -- used by the tests as in `tests/engine/changes.test.ts`.
- `src/shared/coach-provider/live.ts` `createLiveProvider` -- for the live check; build the request like `coach/context.ts` from the generated week and the library names.
- `tests/e2e/coach.spec.ts` -- add the energy scenario.

## Tasks & Acceptance

**Execution:**
- [x] Four recordings + Demo provider import + `tests/coach/demo-provider.test.ts` keyword checks
- [x] `tests/coach/scenarios.test.ts`
- [x] `tests/coach/live-scenarios.test.ts` + `coach-live-scenarios.md` (not yet run)
- [x] E2E energy scenario
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml`

**Acceptance Criteria:**
- Given each Appendix C scenario that reaches a provider, when Vitest runs it against the Demo provider and the engine, then the result matches Appendix C
- Given «Prøv demo» as profile D, when the energy message is sent, then a proposal card shows in Playwright
- Given a team member with a key and `COACH_LIVE_SCENARIOS=1`, when the live test runs, then the results document is written with date and model id

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent).
- Fire nye opptak i `data/coach-demo/`; rekkefølgen i `DEMO_RECORDINGS` er de mest spesifikke først. Nøkkelordene treffer ikke «sliten», «Hei» eller de andre meldingene testene sender (egen test).
- Live-sjekken er en Vitest-fil som hoppes over uten `COACH_LIVE_SCENARIOS=1` og nøkkel, så ingen ny avhengighet trengs. Forespørselen bygges som i appen (norske øktnavn via `plan/view`). Dokumentet er committet som «ikke kjørt ennå», med kommando.
- Lokalt: lint, typesjekk, format, `next build` og 345 tester er grønne. Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| «To økter»-opptaket virker bare før fredag for profil D | low | dager i opptaket | rejected: dokumentert i Design Notes og README; motoren forklarer regelbruddet |
| Dobbel doc-kommentar i `demo.ts` etter redigering | low | to like linjer | patch: fjernet |
| Live-scenarioene er ikke kjørt | medium | ingen nøkkel, koster penger | defer: et teammedlem kjører med egen nøkkel (åpent punkt) |

## Design Notes

The two-sessions recording names Monday and Friday, which fits profile D's fixed pattern (Mon, Wed, Fri, Sun) from Monday. Later in the week the engine turns a past day into a rule break with an explanation, which is the correct behaviour for a recording that can no longer apply.

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm test && npx next build` -- expected: all pass
- CI: Playwright -- expected: pass
