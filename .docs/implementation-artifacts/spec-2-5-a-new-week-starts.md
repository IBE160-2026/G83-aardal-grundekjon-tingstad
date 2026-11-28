---
title: 'Story 2.5: A new week starts'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '0997af173dbdff01ee174b547e212d7b24148a13'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `ensureCurrentWeek` only creates a program's first week. From the next Monday Uke says the plan is not ready, so the user has no plan after week 1 (FR4).

**Approach:** A new pure engine function `generateNextWeek` builds a full week from the previous stored week, the profile, the library and the logs (always empty until Epic 3). `ensureCurrentWeek` calls it for the week that contains today when the program already has an earlier week. Uke shows the new-week `banner` on every week after the program's first one.

## Boundaries & Constraints

**Always:** The engine stays pure (no db, clock or framework). The input is `{ previous: WeekPlan, profile, exercises, weekStart, fastShortRunKm, logs }`, where `logs` is `readonly never[]` until Story 3.4 gives it a type. "Previous" means the latest stored week of the current program before today's Monday, read at its current version. The new week has every R9 day of the current profile's pattern, including days earlier than today. Content is carried per strength template and run type, matched by occurrence: the n-th `upper` session copies the exercises, sets and reps of the previous week's n-th `upper`, and each run type keeps its distance. A template or run type that is missing from the previous week (a partial first week) gets the starting values from the profile. The fast short run uses the program's stored `fastShortRunKm` (R7). There is no progression without logs (R6, R7: keep). Loads stay `null`. Creating the week reuses the 2.3 transaction (`ON CONFLICT DO NOTHING`), so it is idempotent and race-safe and stores version 1 with new slots. Skipped weeks are never filled in.

Banner: shown when `weekStart > weekStart(programStart)`. It contains the ✦ icon (`aria-hidden`) and «Ny uke, dette blir bra! Si ifra til coachen dersom dagene ikke passer eller du vil gjøre andre justeringer.» It uses `role="note"` with `aria-label="Ny uke"`, sits above the counter, is styled with surface, a 2 px accent border, `rounded-lg` and padding 4, and has no close button. It always shows for now; Epic 3 hides it after the first logged session. Design tokens only, WCAG 2.2 AA in both themes, no sideways scroll at 320 px.

**Never:** No migration, no progression rules, no week-9 program card (2.7), no profile replanning (2.6), no week browsing, no change marker.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Normal Monday | week 1 stored, now = next Monday | week 2 with every R9 day, content carried, banner | N/A |
| First visit on Thursday | week 1 stored, now = Thursday of week 2 | week 2 created with all days, Mon–Wed included | N/A |
| Gap of three weeks | week 1 stored, now = week 4 | only week 4 created, built from week 1; weeks 2–3 stay absent | N/A |
| Partial first week | program started Saturday (only the long run) | week 2 has easy short from starting values, long carried | N/A |
| Repeat / parallel visits | week 2 exists or 2 requests at once | one plan week, one version, same slots | N/A |
| First week | weekStart = program start week | no banner | N/A |

</frozen-after-approval>

## Code Map

- `src/shared/engine/plan.ts` -- add `NextWeekInput` and `generateNextWeek`. Reuse `strengthSessions`, `runSessions`, `startingRunDistances`, `DAY_PATTERNS` and `weekdayOf`. Leave `generateFirstWeek` unchanged.
- `src/features/plan/week.ts` L42-L118 `ensureCurrentWeek` -- replace the `monday !== weekStart(startedOn)` early return. Read the previous week's current version into `PlannedSession[]` (stored `exercises` jsonb is the `PlannedExercise[]`, `nameKey` is the template or run type), call the engine, and store the result through a shared insert helper. `CurrentWeek` gets `isNewWeek: boolean`.
- `src/features/plan/components/week-view.tsx` -- render the banner before the hint and the counter.
- `src/shared/ui/banner.tsx` -- new component, styled like `hint-card.tsx` but without a form.
- `src/app/(app)/uke/page.tsx` -- the `!week` text now covers only "no profile".
- `tests/engine/plan.test.ts` -- engine tests. `tests/integration/plan.test.ts` L178 -- replace "never fills in a later week" with the 2.5 cases (dates via `new Date(...)`). `tests/e2e/uke.spec.ts` -- banner absent in week 1.
- UX: `DESIGN.md` L420, `EXPERIENCE.md` L144 and L257-L265, `mockups/key-uke.html` L97.

## Tasks & Acceptance

**Execution:**
- [x] `src/shared/engine/plan.ts` -- `generateNextWeek` -- AC 3
- [x] `tests/engine/plan.test.ts` -- full pattern, carry per template/run type, partial-week fallback, purity (same input gives an equal output), profiles A–E -- AC 3
- [x] `src/features/plan/week.ts` -- next-week branch, `isNewWeek` -- AC 1
- [x] `tests/integration/plan.test.ts` -- Monday, Thursday, three-week gap, idempotent and parallel, banner flag -- AC 1
- [x] `src/shared/ui/banner.tsx`, `week-view.tsx`, `uke/page.tsx` -- banner and texts -- AC 2
- [x] `tests/e2e/uke.spec.ts` -- no banner in week 1; axe still passes -- AC 2
- [x] `sprint-status.yaml` (2-4 → done, 2-5), `sensorveiledning-sporbarhet.md`, README -- status -- CLAUDE.md

**Acceptance Criteria:**
- Given a program with an earlier week, when the user opens Uke in a later week (Europe/Oslo), then exactly that week is stored as version 1 from the engine, and skipped weeks stay absent
- Given a week after the program's first, when Uke renders, then the banner is the first element above the counter, has role and name, and has no close button
- Given the same previous week, profile, library and logs, when `generateNextWeek` runs twice, then the results are equal, and it imports nothing outside `src/shared`

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent), som i 2.3 og 2.4.
- Commits: `7948eda` (motor), `f38a371` (`ensureCurrentWeek`), `cf94186` (banner), `ecc4b94` (R5-vakt etter gjennomgang).
- `previousWeek` leser siste uke før dagens mandag i samme program, på gjeldende versjon, og gjør radene om til motorens form. Finnes ingen tidligere uke (og dagens uke ikke er første uke), får motoren en tom uke og bruker startverdiene.
- `fastShortRunKm` på programmet settes bare i første uke; senere uker leser den.
- Lokalt finnes verken Docker eller Postgres, så integrasjonstestene (65 tester) og Playwright ble hoppet over her. Motortestene, lint, typesjekk og format er grønne. Integrasjonstestene og E2E må gå grønt i CI før merge.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Neste uke kopierte gym-øvelser også når brukeren trener hjemme (R5) | medium | Profil A har gym-øvelser i første uke; med `equipment: home` ble de kopiert. Slår til når Story 2.6 lar brukeren bytte treningssted | patch: kopier bare når alle øvelsene fortsatt er lov, ny test (`ecc4b94`) |
| Integrasjonstestene for matrisen har ikke kjørt lokalt | medium | Ingen Docker eller Postgres på maskinen; 65 tester hoppet over | defer til CI: må være grønn før merge |
| Neste uke leser gjeldende versjon, som senere kan inneholde en R8-reduksjon | low | Ingen R8 finnes før Epic 4; står i Design Notes som risiko | rejected nå: Epic 4 må lese uredusert innhold |
| En løpeøkt uten lagret distanse blir 0 km i `toPlannedSession` | false | `ensureCurrentWeek` lagrer alltid `distanceKm` for løp, så raden kan ikke være null | rejected |
| Banner og velkomsttips kan vises samtidig i uke 2 | low | Begge er ønsket av UX; banneret ligger øverst som spesifisert | rejected |

## Design Notes

Carry by occurrence keeps an exercise swap (Epic 4) in later weeks without a rule change. An R8 reduction is its own later version, and Story 4.x must make sure the next week reads the unreduced content. That is noted here as a risk, not built now.

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test` -- expected: all pass
- `npm run test:e2e` -- expected: Uke tests pass
