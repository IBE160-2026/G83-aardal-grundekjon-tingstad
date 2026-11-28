---
title: 'Story 3.5: See previous and recommended load, and pace'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: 'b118b0bf75febf2c765c1e7dc11c86b0cf125d1b'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The plan now progresses (3.4), but the user never sees it. The exercise card does not say what they lifted last time or what to aim for, and runs do not show the previous pace (FR5).

**Approach:** The exercise card shows «Forrige: X kg · Anbefalt: Y kg» for an exercise logged before, and prefills the load stepper with the recommended load. Uke shows the `pace-line` «Sist: m:ss min/km» on runs whose run type has been logged, and Løpelogg for a fast short run shows «Sist løp du denne på m:ss per km. Klarer du å slå det i dag?».

## Boundaries & Constraints

**Always:**
- **«Forrige»** is the load of the last set with a load in the user's latest earlier session with this exercise (finished or not, before this session). **«Anbefalt»** is the load stored on the plan for this session (3.4). The line shows only when the exercise was logged before.
  - If there is no recommended load yet (null), the line is «Forrige: X kg» only.
  - Recommended is shown in `accent` (contrast as in DESIGN.md), and loads use a decimal comma.
  - Bodyweight exercises show «Forrige: N reps» instead.
- **Prefill:** the first set's load starts at the recommended load, else the previous load, else empty (3.1 decision). Later sets start at the previous set in this session, as today.
- **Pace** is a pure engine function, `formatPace(seconds, km)`, which gives `m:ss` per km rounded to the nearest second (for example 1865 s / 5.2 km → «5:59»). It is computed only for display and never stored.
- **Previous run of a run type:** the latest saved run of that type in the current program before the run shown (by date). Uke shows «Sist: m:ss min/km» on each run row (`text-meta`, muted, as text), and nothing the first time.
- **Fast short run** in Løpelogg with a previous pace: the challenge text replaces nothing (the fixed-distance note stays). It is not shown the first time.
- Data comes through the slices' `api.ts`: `logging.api.getPreviousLoads(userId, exerciseIds, beforeSlotId)` and `getRunPaces(userId, slotsByRunType, …)`, or `plan.history` as in 3.4. Every query filters on the user id.
- Bokmål, design tokens, WCAG 2.2 AA, 320 px and 200 % text.

- **Decision 2026-11-28 (user, after a party-mode discussion): 3.5 is delivered as two PRs from `main`.** The stacked PRs #46–#50 are merged first. This spec is part 1, the display change (title «Story 3.5: …»). The demo seed, where «Prøv demo» logs a previous week for profiles A–D through the slices' `api.ts` and has at least one finished session in the current week so the counter is not 0, is part 2 with its own spec and PR, «Story 3.5 (del 2): demo seed». It comes right after, and both are merged before Story 3.6. Part 2 also updates the E2E files that assume the demo program starts today.

**Never:**
- No demo seed in this PR (part 2).
- No change to progression.
- No storing of pace.
- No popup (3.6).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Logged before, plan has load | last 20 kg, plan 22 kg | «Forrige: 20 kg · Anbefalt: 22 kg», stepper 22 | N/A |
| Logged before, plan null | last 20 kg | «Forrige: 20 kg», stepper 20 | N/A |
| Never logged | | no line, stepper empty | N/A |
| Bodyweight | last 12 reps | «Forrige: 12 reps» | N/A |
| Run type logged | 5,2 km in 31:05 | «Sist: 5:59 min/km» | N/A |
| First run of type | | no pace-line | N/A |
| Fast short with pace | | challenge text | N/A |
| Pace rounding | 1799 s / 6 km = 4:59,8 | «5:00» | N/A |

</frozen-after-approval>

## Code Map

- `src/features/logging/components/exercise-logger.tsx` -- add the line above the status, and take `initialLoad` from the page. `src/app/(okt)/okt/[slotId]/[exerciseId]/page.tsx` -- builds `initialLoad` (3.1 decision: empty the first time).
- `src/features/logging/log.ts` `getLoggingSession` -- add `previous` per exercise (the last load or reps from an earlier session log of the user). The recommended load is the planned `load` (add it to `SessionDetail.exercises` from `plan/week.ts` `getSession`).
- `src/features/logging/run.ts` / `components/run-logger.tsx` -- previous pace for the fast short run.
- `src/features/plan/components/week-view.tsx` `DayRow` and `sessionMeta` -- the pace-line. `src/app/(app)/uke/page.tsx` fetches paces.
- `src/shared/engine/` -- `formatPace` (in `logs.ts` or a new `pace.ts`).
- `src/features/plan/history.ts` / `logging/history.ts` -- the run logs with duration (add `durationSeconds`).
- Tests: `tests/engine/` (pace), `tests/integration/logging.test.ts` (previous load, paces), `tests/e2e/strength-log.spec.ts` (line hidden the first time).
- UX: `EXPERIENCE.md` L130 pace-line, Flow 6, `DESIGN.md` L424, `mockups/key-ovelseslogg.html`, `key-uke.html` L106–L107.

## Tasks & Acceptance

**Execution:**
- [x] `formatPace` + engine tests -- AC 5
- [x] logging: previous load per exercise, previous pace per run type, `durationSeconds` in the history + integration tests -- AC 1–4
- [x] `getSession` returns the planned load; exercise card line and prefill -- AC 1, 2
- [x] Uke pace-line and fast-short challenge in Løpelogg -- AC 3, 4
- [x] E2E: no line and no pace the first time; prefill unchanged the first time -- AC 2, 3
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given an exercise logged before, when its card opens, then «Forrige / Anbefalt» shows with the recommended load in accent, and the load stepper starts at the recommended load (or the previous one)
- Given a run type logged before, when Uke renders, then the run row shows «Sist: m:ss min/km», and a fast short run in Løpelogg shows the challenge

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent), på en gren laget fra `main` etter at stabelen #46–#51 var merget.
- `formatPace` ligger i `src/shared/engine/logs.ts`.
- `plan.api.getSession` gir nå `load` per øvelse (den anbefalte vekten). `getLoggingSession` gir `previous` per øvelse: siste sett med vekt i den nyeste tidligere økta, eller siste reps for kroppsvekt, og aldri samme økt.
- Pace: `logging.api.getFinishedLogs` gir også `durationSeconds`. `plan/history.ts` har `runPaces` (Uke, via `getCurrentWeek().paces`) og `previousPace` (Løpelogg). De bruker siste fullførte løpetur av samme type før dagen i gjeldende program.
- Lokalt: lint, typesjekk, format, `next build` og 252 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Demoen viser fortsatt ingen forrige vekt eller pace, fordi ingenting er logget | medium | Demoprogrammet starter i dag | defer: «Story 3.5 (del 2): demo seed», besluttet av brukeren |
| Pace tar bare med fullførte løpeturer, ikke en lagret, ufullført tur fra i dag | low | `getFinishedLogs` filtrerer på effektiv status | rejected: «forrige» er en ferdig tur, og en tur fra i dag blir ferdig ved midnatt |
| Uke gjør ett ekstra databasekall for pace hos løpere | low | `runPaces` i `getCurrentWeek` | rejected: lite kall, bare for løpefokus |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
