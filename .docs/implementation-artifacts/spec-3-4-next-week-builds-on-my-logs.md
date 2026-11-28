---
title: 'Story 3.4: Next week builds on my logs'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '51ed0d59cfac5c68588263308a909e56d97d71f9'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Next week copies last week's loads and distances, so logging changes nothing. The plan never progresses and never steps back (FR14).

**Approach:** A pure engine module (`src/shared/engine/progression.ts`) applies R6, R7 and R12 and the progression table to the previous week's planned values, using the program's finished logs as plain data. `generateNextWeek` uses it, `ensureCurrentWeek` passes the logs from `logging.api`, and the resulting loads and distances are stored on the new week. `chooseRenewal` (2.7) passes the logged loads the same way.

## Boundaries & Constraints

**Always:**
- **Log input** (built by `logging.api.getProgramLogs`, effective status finished, in date order):
  - Strength: `{ kind, date, effort | null, reduced, exercises: [{ exerciseId, plannedSets, plannedLoad, sets: [{ reps, loadKg }] }] }`.
  - Run: `{ kind, date, runType, effort | null, reduced, distanceKm }`.
  - `reduced` is always false until Epic 4 (R8).
- **Per exercise result:** completed means every planned set has ≥ 1 rep.
  - Completed with `easy` or `ok`: increase.
  - Completed with `hard`, or not completed (including 0 reps): keep, and it counts for R12.
  - Auto-finished (effort null): completed parts keep and are skipped for R12; parts that were not completed count.
  - Not logged, or reduced: skipped.
  - An increase resets the count. The 2nd counted result in a row gives −10 % and resets the count. The count runs over the whole program history, while value changes come only from the previous week's sessions.
- **R6 strength:**
  - Base: the previous week's planned load. When it is null, the first logged load of the exercise is the starting load. With no logged load the exercise stays sets and reps only.
  - Increase: load × 1.1 rounded to the nearest 0.5 kg. If that is not higher, reps + 1 instead.
  - Bodyweight: reps + 1 up to 20, and 20 is kept.
  - Step back: load −10 % rounded to 0.5 kg; bodyweight reps −10 % rounded, at least 1.
  - Lett and Passe are the same.
- **R7 running** (easy short runs and the long run each progress by run type):
  - Increase: distance × 1.1 rounded to 0.5 km, at least +0.5 km (see the decision below).
  - The fast short run keeps its fixed distance and is never counted.
  - Caps: a run is at most the longest run in the 30 days before the week × 1.1 (the self-reported longest run when there is none), and the week's total is at most the previous week's logged total × 1.1. If the total exceeds the cap, increases are undone on easy short runs first, then the long run. A cap never cuts below the previous value. Step back: −10 % rounded to 0.5 km, at least 0.5.
- **Decision 2026-11-28 (user): one change per week.** When an exercise or run type has several results in the previous week, the value changes once. If any result that week triggers R12, it steps back. Otherwise the week's last result decides (increase or keep). R12 still counts every result.
- **Decision 2026-11-28 (user, during implementation): the 30-day cap allows at least one step.** The cap is the larger of the longest run × 1.1 and the longest run + 0.5 km, so a long run under 5 km can grow. The weekly cap of +10 % still holds.
- **Decision 2026-11-28 (user): a running increase is at least +0,5 km** (the larger of × 1,1 rounded to 0,5 and +0,5), always within the 30-day and weekly caps.
- **Decision 2026-11-28 (user):** the spec is kept as one story and one PR (about 2,000 tokens).
- **The engine stays pure** (no clock or db, ESLint), and its outputs are stored on the plan. Nothing outside the engine recomputes them.
- `ensureCurrentWeek` and `chooseRenewal` call `logging.api` (plan → logging is an allowed edge).

**Never:**
- No UI change (3.5 shows previous and recommended values).
- No R8 reductions (Epic 4).
- No change to how 2.6 replanning picks content.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First log easy | planned null, logged 20 kg, completed, ok | next 22 kg | N/A |
| Small load | 12,5 kg completed easy | 14 kg (nearest 0,5) | N/A |
| No gain | 2 kg → 2,2 → 2 | 2 kg, reps + 1 | N/A |
| Hard | completed, hard | keep, count 1 | N/A |
| 0 reps | one set with 0 reps | keep, count 1 | N/A |
| 2nd in a row | hard, then not completed | −10 % | N/A |
| Skipped between | hard, not logged week, hard | −10 % (skip doesn't break) | N/A |
| After step back | 3rd hard | keep (count 1) | N/A |
| Bodyweight | 19 reps → easy | 20, then 20 kept | N/A |
| Auto-finished | effort null, completed | keep, not counted | N/A |
| Run easy | easy short 3 km, ok | 3,5 km within caps | N/A |
| Fast short | any | fixed | N/A |
| 30-day cap | longest 4 km, long 4 km ok | 4,5 (cap max(4,4; 4,5)) | N/A |
| 30-day cap, longer plan | longest 4 km, long 5 km ok | 5 km kept (5,5 > cap 4,5; never below planned) | N/A |
| Weekly cap | total 10 → candidates 11,5 | easy shorts undone first | N/A |

</frozen-after-approval>

## Code Map

- `src/shared/engine/plan.ts` `generateNextWeek` (L158–L192) -- copies the previous week, and sets `load: null` on the copy (must keep the load now). `NextWeekInput.logs: readonly never[]` becomes the log type. `generateRenewedWeek` `loads`. `startingRunDistances`, `floorToStep`.
- `src/shared/engine/plan-constants.ts` -- `DISTANCE_STEP_KM` (0.5) and `GOAL_DISTANCE_KM`. Add named constants: `LOAD_STEP_KG`, `INCREASE_FACTOR = 1.1`, `STEP_BACK_FACTOR = 0.9`, `MAX_BODYWEIGHT_REPS = 20`, `STEP_BACK_AFTER = 2`, `RECENT_RUN_DAYS = 30`.
- `src/shared/engine/logs.ts` -- `effectiveLogStatus`, `MIN_COMPLETED_REPS`.
- `src/features/logging/` -- add `getProgramLogs(userId, programId, today)` (joins session_log, set_log, run_log and slot → plan_week → program, plus planned values from `plan.api.getSession` or a plan query). Export it in `api.ts`.
- `src/features/plan/week.ts` `ensureCurrentWeek` L182 (`logs: []`), `renewal.ts` L99 (`loads: []`).
- Tests: `tests/engine/progression.test.ts` (new, one test per row of the table and per R6/R7/R12 case), `tests/engine/plan.test.ts` (next week without logs is unchanged), `tests/integration/plan.test.ts` (log a week, then open the next week).

## Tasks & Acceptance

**Execution:**
- [x] `plan-constants.ts`, `progression.ts` + `tests/engine/progression.test.ts` -- AC 1–6
- [x] `plan.ts` `generateNextWeek` / `generateRenewedWeek` use it, and the copy keeps the load -- AC 1
- [x] `logging/` `getProgramLogs` + `api.ts` -- AC 7
- [x] `plan/week.ts`, `renewal.ts` pass the logs -- AC 1, 7
- [x] `tests/integration/plan.test.ts` -- the stored week has the progressed values (strength and run) -- AC 7
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given logs of the previous week, when the next week is created, then its loads and distances follow R6, R7 and R12, and they are stored on the new plan version
- Given the progression table, when `tests/engine` runs, then every row has a test for strength and for running
- Given no logs, when the next week is created, then it equals the previous week's values (2.5 behaviour)

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Commits: `8906277` (motor og tabelltester), `7e931f5` (`generateNextWeek`), `80d2b0d` (logger fra plan og logging, integrasjonstester) og testtyping.
- `getProgramLogs` i Code Map ble delt i to for å respektere eierskapet (AD-3). `logging.api.getFinishedLogs` gir loggene for gitte sesjonsplasser, og `plan/history.ts` `programLogs` setter dem sammen med det planlagte innholdet som plan eier.
- Kopien av forrige uke beholder nå belastningen (før ble den satt til `null`), og progresjonen legges på etterpå.
- Ukegrensen bruker forrige ukes loggede total over alle løpetyper, også den raske korte turen. Den angrer økninger på rolige korte turer først, og deretter langturen. En grense kutter aldri under planlagt verdi.
- Et tilbakesteg som ikke gir lavere verdi etter avrunding, trekker ett trinn (0,5 kg, 0,5 km eller én rep), og aldri under 0 kg, 0,5 km eller 1 rep.
- Lokalt: lint, typesjekk, format, `next build` og 250 tester er grønne. Integrasjonstestene kjører i CI.

## Spec Change Log

- 2026-11-28: the engine tests showed that R7's 30-day cap (longest × 1.1) with 0.5 km steps stops a long run under 5 km from ever growing, which conflicts with the decision of at least +0.5 km. The user chose "at least one step": the cap is max(longest × 1.1, longest + 0.5). The frozen block and the matrix are updated with that decision. KEEP: the weekly cap of +10 %, undoing easy short runs first.

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| R7 sin 30-dagersgrense låste langturer under 5 km med trinn på 0,5 km | high | Motortesten viste at 3 km aldri ble 3,5 | intent gap: brukeren valgte «minst ett trinn», se Spec Change Log |
| En lokal variabel `exercises` skygget for biblioteket i `generateNextWeek` | high | Typesjekken og sju motortester feilet | patch: omdøpt til `progressed` |
| Flere testforventninger var regnet feil (avrunding 52,25 → 52,5, ukegrensen ved én loggført tur) | medium | Testene feilet mot riktig regel | patch: forventningene rettet etter at reglene ble sjekket, uten å endre motoren |
| Omplanlegging (2.6) bruker fortsatt startinnhold, ikke progresjon | low | `replanWeek` ble ikke endret (spec: «Never») | defer: står i spec som utenfor |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests -- expected: pass
