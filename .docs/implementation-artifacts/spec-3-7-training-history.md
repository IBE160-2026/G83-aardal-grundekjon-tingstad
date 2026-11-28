---
title: 'Story 3.7: Training history'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '5ad8c8bcc0cff56444024594d20b85e983b52686'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Historikk tab is a placeholder. A user cannot look back at the sessions they have done, so progress over time is invisible (FR8).

**Approach:** Historikk lists the user's finished sessions newest first, from every program, with date, session name, status and effort. Each row opens Øktdetalj (`/historikk/[slotId]`), which is read-only and shows the logged sets, or distance, time and pace, plus effort and note. An empty history shows a supportive text and «Gå til Uke».

## Boundaries & Constraints

**Always:**
- **Finished** means the effective status from the engine (3.3): an explicitly finished log, or one left open past midnight. Only the user's own logs are listed (every query filters on the user id, NFR2).
- **Ownership (AD-3):**
  - `logging` lists its finished logs: `getHistory(userId, today)` and `getHistoryDetail(userId, slotId, today)`.
  - It asks `plan.api.describeSlots(userId, slotIds)` for each slot's date, kind, name and planned exercises (with Norwegian names and planned sets) at its current version. The planned exercises are what the status is computed from.
- **Row:**
  - Day and date as text («Tirsdag 24. november»), the session name, the status as icon and text («✓ Fullført», «◐ Delvis fullført», «○ Ikke fullført»), and the effort («Lett», «Passe», «Tung»).
  - A session finished at midnight shows «Fullført ved midnatt» instead of the effort.
  - Each row is one link.
- **Øktdetalj:**
  - The heading (session name), date, status and effort.
  - Strength: each planned exercise with its logged sets («Sett 1: 20 kg × 10 reps», bodyweight without kg), or «Ingen sett logget».
  - Run: «Distanse», «Tid» and «Pace» (3.5 `formatPace`).
  - The note under «Notat» when there is one.
  - «Tilbake til historikken». No inputs.
  - Another user's slot, an unknown slot or an unfinished session gives `notFound()`.
- **Empty:** «Ingen økter ennå. Når du har logget din første økt, dukker den opp her.» with a «Gå til Uke» link styled as `button-primary`.
- **Loading:** `historikk/loading.tsx` is a static skeleton. Any pulse uses `motion-safe:` only, so there is no movement with reduced motion.
- Bokmål, design tokens, WCAG 2.2 AA, 320 px and 200 % text. The tab bar stays visible (Historikk is a tab).

**Never:**
- No editing or reopening (locked in V1).
- No streaks or records (stage 2).
- No filtering or paging (the volume in V1 is small).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Finished sessions | 3 logs over 2 weeks | newest first, date, name, status, effort | N/A |
| Auto-finished | open log from yesterday | listed, «Fullført ved midnatt» | N/A |
| In progress today | open log today | not listed | N/A |
| Old program | logs from a previous program | still listed | N/A |
| Empty | no finished logs | empty text and «Gå til Uke» | N/A |
| Detail strength | sets with 0 reps | each set shown, status partly | N/A |
| Detail run | 5,2 km, 31:05 | 5,2 km · 31:05 · 5:59 min/km | N/A |
| Other user / unknown / unfinished | slot id | | `notFound()` |

</frozen-after-approval>

## Code Map

- `src/app/(app)/historikk/page.tsx` -- the placeholder to replace. Add `loading.tsx` and `[slotId]/page.tsx` (with `not-found.tsx` in the style of `uke/[slotId]`).
- `src/features/logging/history.ts` -- `getFinishedLogs` (3.4/3.5, by slot ids). Add `getHistory` and `getHistoryDetail`, which list the user's finished `session_log` rows (with note and effort, run log and sets). `summary.ts` `STATUS_TEXT` and the format helpers in `validation.ts`.
- `src/features/plan/` -- add `describeSlots(userId, slotIds)`: the slot → plan_week → current version's `version_session` (kind, nameKey, date, exercises), with names from the library, the user id filtered. `view.ts` `dayName` and `sessionName`.
- `src/shared/engine/logs.ts` -- `effectiveLogStatus`, `strengthStatus`, `runStatus` and `formatPace`.
- Components: `features/logging/components/history-list.tsx` and `history-detail.tsx`.
- Tests: `tests/integration/logging.test.ts` (list order, auto-finished, in progress excluded, other user, detail, old program), `tests/e2e/history.spec.ts` (demo: seeded week listed, detail opens, empty state for a new user, axe, 320 px).
- UX: `EXPERIENCE.md` L43–L44, L88, L158, L162, Flow 5, `mockups/key-historikk.html`.

## Tasks & Acceptance

**Execution:**
- [x] `plan.api.describeSlots` -- AC 1, 2
- [x] `logging` `getHistory`, `getHistoryDetail` + integration tests -- AC 1, 2
- [x] Historikk list, empty state, loading skeleton, Øktdetalj page -- AC 1–4
- [x] `tests/e2e/history.spec.ts` -- AC 5
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given finished sessions, when Historikk opens, then they are listed newest first with date, name, status and effort, and only the user's own
- Given a session in the list, when it is opened, then Øktdetalj shows its sets or run values, effort and note, read-only
- Given no finished sessions, then the empty text and «Gå til Uke» show
- Given a demo user, when Historikk opens in Playwright, then the seeded previous week is listed and a detail opens

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent).
- `plan/describe.ts` `describeSlots` beskriver brukerens sesjonsplasser ved gjeldende versjon, med øvelsesnavn fra biblioteket. `logging/journal.ts` har `getHistory` og `getHistoryDetail` (effektiv status fra motoren, og avviser en sti som ikke er UUID før spørringen).
- Visningen ligger i `logging/components/history-view.tsx` (server-komponent), med `historikk/loading.tsx` (puls bare med `motion-safe:`) og en egen `not-found.tsx`.
- Lokalt: lint, typesjekk, format, `next build` og 260 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| En sti som ikke er UUID ville gitt Postgres-feil i detaljen | medium | `session_slot_id` er `uuid` | patch: UUID-sjekk før spørringen, og egen test |
| Øktnavn og ukedager er definert på nytt i visningen i stedet for å gjenbrukes fra plan | low | `SESSION_NAMES`/`DAY_NAMES` finnes også i `plan/view.ts` | rejected nå: logging kan bare importere `plan.api`, og de er ikke eksportert der; kan flyttes til `shared` senere |
| Ingen paging | low | Hele historikken hentes | rejected: volumet i V1 er lite (spec) |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
