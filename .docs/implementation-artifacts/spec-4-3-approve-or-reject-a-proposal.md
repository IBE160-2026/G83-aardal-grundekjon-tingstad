---
title: 'Story 4.3: Approve or reject a proposal'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '35e86348388ea3eb32bb003f85348e0ed6e03641'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
  - '{project-root}/.docs/implementation-artifacts/spec-4-2-the-coach-proposes-a-valid-change.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A proposal card (4.2) only shows the change. The user cannot accept or decline it, so the coach still cannot change the plan (FR11).

**Approach:** The card gets «Avvis» and «Godkjenn». Approving runs one database transaction in `coach` that calls `plan.api.applyChanges`, which checks the base version, recomputes the change with the engine and stores the next version of the week (and any excluded days). Rejecting changes nothing. Every repeat, double click or old proposal has no extra effect (NFR9).

## Boundaries & Constraints

**Always:**
- **Approve** (`coach` server action `approveProposalAction(proposalId)`): in one transaction, lock the proposal row; `approved` already → return the stored result with no new version; `rejected`, `stale` or `discarded` → no change; `pending` → `plan.api.applyChanges(tx, userId, { changes, base, now })`.
- **`plan.api.applyChanges`**: locks the current week (as `replanFromToday`), returns `stale` when the week id or version differs from the base, or when the engine now gives a rule break (for example the day has passed). Otherwise it stores version + 1 with the engine's week, keeps each session's slot id (a moved, reduced or swapped session keeps its slot; a dropped one gets no row in the new version), adds the excluded days to `plan_day_exclusion`, and sets `current_version`.
- The engine's `applyChanges` also returns, for each session in the new week, the index of the session it came from, so slot ids are kept without guessing by date.
- **Card states** (`proposal-card`, UX-DR23):
  - `pending`: «Avvis» (`button-secondary`) and «Godkjenn» (`button-primary`) side by side; both disabled at once when either is pressed.
  - `approved`: `proposal-card-approved` (success border), «Godkjent ✓» announced (`role="status"`), the lines kept, and «Se dagens økt» as the only primary button: a link to today's session in Uke (`/uke/[slotId]`), or to `/uke` when there is no session today.
  - `rejected`: the muted line «Avvist. Planen er uendret.»
  - `stale`: «Planen er endret siden forslaget ble laget, så det er ikke brukt. Send meldingen på nytt.» with no buttons.
- **Reject** (`rejectProposalAction(proposalId)`): `pending` → `rejected`; any other status stays.
- A failure gives the error message «Noe gikk galt. Planen er uendret.» on the card and keeps the buttons.
- Only the user's own proposals can be approved or rejected; an unknown id gives the error message.
- The week plan shows the new version with no change marker (FR15).

**Never:**
- No medical classification or swap offer (4.4), and no new recordings (4.5).
- No undo of an approved proposal.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Approve | pending, base current | version + 1, status approved, «Godkjent ✓» | N/A |
| Approve twice | two approvals at the same time | one new version, both return approved | N/A |
| Approve again | already approved | same result, no new version | N/A |
| Stale | plan changed after the proposal | status stale, plan unchanged, stale text | N/A |
| Reject | pending | status rejected, plan unchanged, muted line | N/A |
| Reject after approve | approved | stays approved | N/A |
| Exclude days | approved exclude thu–sun | exclusions stored, a later move to Friday is a rule break | N/A |
| Other user | another user's proposal id | | error message, nothing changes |

</frozen-after-approval>

## Code Map

- `src/shared/engine/changes.ts` -- add `origins: number[]` to the ok result (index into the input week's sessions, aligned with the sorted output).
- `src/features/plan/changes.ts` -- `previewChanges`; add `applyChanges(tx, userId, input)` sharing the context building. `replan.ts` `readCurrent` (lock), `week.ts` `storeSessions` (takes slot ids), `planDayExclusion`.
- `src/features/coach/` -- new `proposals.ts` (approve, reject), actions in `actions.ts`, `chat.ts` `toProposal`/`ChatProposal` (add `todaySlotId` for the link), `components/proposal-card.tsx` (states and buttons), `coach-chat.tsx` (update a bubble's proposal).
- Tests: `tests/engine/changes.test.ts` (origins), `tests/integration/coach.test.ts` (approve, twice at the same time, again, stale, reject, other user, exclusions), `tests/e2e/coach.spec.ts` (demo approve → Uke shows the change).
- UX: `DESIGN.md` L175–L186 and L412, `EXPERIENCE.md` L136, Flow 1.

## Tasks & Acceptance

**Execution:**
- [x] Engine origins + test
- [x] `plan.api.applyChanges` + integration tests
- [x] `coach` approve/reject + actions + integration tests
- [x] Card states and buttons + E2E
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml`

**Acceptance Criteria:**
- Given a pending card, when «Godkjenn» is pressed, then version + 1 is stored in the same transaction as `approved`, and Uke shows the change
- Given a pending card, when «Avvis» is pressed, then the status is `rejected` and the plan is unchanged
- Given two approvals at the same time, then one new version is made
- Given a changed plan, when «Godkjenn» is pressed, then the status is `stale` and the plan is unchanged
- Given a demo user in Playwright, when a proposal is approved, then the change appears in the week plan

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent).
- Motoren følger hver økt med et `Map` fra arbeidskopi til indeks i inndata; en økt som flyttes fra en ekskludert dag får samme opphav. `plan.api.applyChanges` bruker `origins` til å gi hver økt sin gamle slot i `storeSessions`.
- Låserekkefølge: forslagsraden (`FOR UPDATE`) først, så plan-uka (via `readCurrent` med lås). Profilendring låser bare plan-uka, så det blir ingen motsatt rekkefølge.
- «Se dagens økt» lenker til `/uke/[slotId]` for dagens økt; Coach-siden finner den fra gjeldende uke, og godkjenningen returnerer den nye etter lagring.
- `revalidatePath("/uke", "layout")` etter godkjenning, så Uke viser ny versjon.
- E2E bruker demoprofil D (se Design Notes).
- Lokalt: lint, typesjekk, format, `next build` og 316 tester er grønne. Integrasjon og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Loggede økter og ekskluderte dager leses utenfor transaksjonen i `applyChanges` | low | `getLoggedSlotIds` og `getExcludedDays` bruker `getDb()` | rejected: plan-uka er låst, og en logg som kommer samtidig kan bare gjøre forslaget strengere neste gang |
| `import` av `next/cache` lå midt i importlista | low | eslint-stil | patch: flyttet øverst |
| E2E kan finne den nye distansen et annet sted i Uke | low | `getByText(after).first()` | rejected: lav risiko; integrasjonstesten sjekker versjon og sett eksakt |
| Integrasjon og E2E er ikke kjørt lokalt | medium | ingen Docker | defer til CI: må være grønne før merge |

## Design Notes

The epics' Playwright criterion names demo profile B; the test uses profile D as in 4.2, because D always has a run today or later this week to reduce, while B has no session on Sunday.

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
