---
title: 'Story 4.2: The coach proposes a valid change'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '4e5458210dafb9987253b281b9638e23e1fc1e08'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
  - '{project-root}/.docs/implementation-artifacts/spec-4-1-talk-to-the-coach.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The coach can only talk (4.1). A user who says «Må bli ferdig på 40 min i dag» or «Jeg er borte torsdag til søndag» gets no concrete change, so the week still has to be replanned by hand (FR10, FR12, FR15).

**Approach:** The engine owns a closed set of plan changes and one pure function that applies them to the current week, checks the rules and returns the new week with before → after lines, or a rule break. The provider returns a reply plus a list of changes (never numbers or ids); the coach stores a proposal and shows a `proposal-card` with only the changed lines, or, on a rule break, the explanation from code. Approving and rejecting come in 4.3.

**Decisions (2026-11-29):** one story, one spec and one PR (about 3000 tokens, accepted by the user instead of a split into engine and proposal flow).

## Boundaries & Constraints

**Always:**
- **Plan changes** (`shared/engine/changes.ts`, Zod schema, days as weekday names `monday`…`sunday`):
  - `exclude_days { days }`: no sessions on those days this week. Sessions on them are removed; the session with the highest priority (the long run, else the earliest) is moved to the nearest free earlier day from today, else the nearest later day, if R2, R3 and the exclusions still hold. At most one is moved (Appendix C); the rest are dropped.
  - `move_session { from, to }`: the target day is free, from today, not excluded, and R2 and R3 hold.
  - `drop_session { day }`: dropping the long run while another run stays is a rule break (key session, R10).
  - `reduce_session { reason: energy | time }` (R8): today's unlogged session, else the next one. Strength: one set fewer per exercise (at least 1). Run: 25 % shorter, rounded to 0.1 km. The full value is kept on the session (`fullSets`, `fullDistanceKm`), and the next week copies the full value, so the reduction is not carried forward.
  - `swap_exercise { exercise }` (the Norwegian name as shown in the plan): every unlogged session from today with that exercise gets another library exercise of the same pattern that fits where the user trains and is not already in the session; sets and reps kept, no load.
  - `swap_to_bodyweight {}`: every exercise in unlogged strength sessions from today that is not a home exercise gets a home exercise of the same pattern (or its fallback pattern), with the bodyweight reps for the experience and no load. The session count is unchanged.
- **`applyChanges(week, changes, context)`** returns `{ ok: true, week, lines }` or `{ ok: false, reason }` (a Norwegian sentence). Rule breaks include: a change to a day before today or a logged session (AD-8), an unknown day or exercise, no alternative exercise, a strength change for a running profile, and a list that changes nothing. Lines come from the existing `changedDays` and `changeLines`.
- **Provider result:** `{ reply, changes }`. Live uses a JSON schema made with `z.toJSONSchema` from the engine's change schema and validates with Zod. An empty list is a normal reply with no proposal.
- **Demo provider:** recordings in `data/coach-demo/*.json` (keyword rules, reply, changes). The C9 recording matches «40 min» or «dårlig tid»/«lite tid» and answers «Greit! Her er et forslag:» with `reduce_session { reason: time }`.
- **Tables (migration 0009, cascade from user):** `change_proposal` (owned by `coach`: the coach message it belongs to, status `pending` | `approved` | `rejected` | `stale` | `discarded`, the changes, the before → after lines, the base week id and version, the reason when discarded) and `plan_day_exclusion` (owned by `plan`: user, date, unique). The deletion test covers both. 4.2 writes no exclusions (4.3 does on approval) but `move_session` reads them.
- **Chat:** a valid proposal stores `pending` and shows the coach's reply with a `proposal-card` «Forslag: endringer» listing each line as text, with no buttons yet. A rule break stores `discarded`, no card, and the coach bubble says «Det får jeg dessverre ikke til å passe. [grunn]. Vil du prøve noe annet? Planen din er som den var.» The stored chat shows the cards again after a reload.
- The plan is never changed in this story.

**Never:**
- No approve, reject or stale handling (4.3), and no medical classification (4.4).
- The model never supplies numbers, ids or dates; the engine resolves them.
- The old validator `validateWeek` is not loosened: changed weeks get their own checks.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| C9 demo | profile A, «Må bli ferdig på 40 min i dag» | card: each exercise of today's (or next) session «3 → 2 sett» | N/A |
| R8 run | profile D, reduce energy | 7,5 km → 5,6 km on today's run | N/A |
| Away Thu–Sun | profile D, exclude thu–sun | no sessions Thu–Sun, long run moved earlier if valid, at most one moved | N/A |
| Two sessions | profile D, drop two, long run kept | 2 sessions | dropping the long run → discarded |
| Home | profile B, swap to bodyweight | gym exercises → home exercises, same count | running profile → discarded |
| Move breaks R3 | move to a day next to a hard run | | discarded, explanation |
| Past / logged | change Monday when today is Wednesday | | discarded, AD-8 |
| No changes | `changes: []` | normal coach bubble, no proposal | N/A |

</frozen-after-approval>

## Code Map

- `src/shared/engine/plan.ts` -- `WeekPlan`, `PlannedSession`, `PlannedExercise`, `changedDays`, `generateNextWeek` (copies the previous week's exercises and distances: use `fullSets`/`fullDistanceKm` when set), `candidates` (exercise candidates by pattern and equipment, reuse), `STARTING_VOLUME`, `PATTERN_FALLBACK`, `TEMPLATE_BODY_PARTS`.
- `src/shared/engine/validate.ts` -- R2/R3 logic to reuse for changed weeks (extract helpers, keep `validateWeek` behaviour).
- New `src/shared/engine/changes.ts` -- schema, types, `applyChanges`.
- `src/features/plan/replan.ts` `readCurrent` (current week, version, slot ids) -- reuse (export or move to `week.ts`). `view.ts` `changeLines`, `dayName`. Add `previewChanges(userId, changes, now)` and `getExcludedDays` to `plan.api`.
- `src/features/logging/` -- add `getLoggedSlotIds(userId, slotIds)` (any log row) to `logging.api`.
- `src/shared/coach-provider/` -- `types.ts` (result with `changes`), `live.ts` (schema from the engine), `demo.ts` (recordings), `data/coach-demo/c9-time-limited.json`.
- `src/features/coach/chat.ts` -- after the provider: no changes → as 4.1; changes → `plan.api.previewChanges` → proposal row + reply. `messages.ts` joins the proposal. `components/coach-chat.tsx` + new `components/proposal-card.tsx`.
- `src/shared/db/schema/` -- `change_proposal` in `coach.ts`, `plan_day_exclusion` in `plan.ts`, migration 0009.
- Tests: `tests/engine/changes.test.ts` (each type valid + at least one rule break, R8 strength and run, exclusions with R2/R3/R9, move with R10 key session, AD-8, bodyweight keeps count, next week reads full values), `tests/coach/demo-provider.test.ts` (C9 match and fallback), `tests/coach/live-provider.test.ts` (schema, changes validated), `tests/integration/coach.test.ts` (pending and discarded proposals, plan unchanged), deletion test, `tests/e2e/coach.spec.ts` (demo C9 shows the card).
- UX: `EXPERIENCE.md` L136–L137, Flow 1 (L217–L229), `mockups/key-forslagskort.html`.

## Tasks & Acceptance

**Execution:**
- [x] Engine: `changes.ts`, R2/R3 helpers, `fullSets`/`fullDistanceKm` in `generateNextWeek` + `tests/engine/changes.test.ts`
- [x] Schema + migration 0009 + deletion test
- [x] `logging.api.getLoggedSlotIds`, `plan.api.previewChanges`/`getExcludedDays`
- [x] Provider: result with changes, Live schema, Demo recordings + C9 + tests
- [x] Coach: proposal storage, discarded explanation, messages with proposals + integration tests
- [x] UI: `proposal-card.tsx` in the chat + E2E
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml`

**Acceptance Criteria:**
- Given each change type, when the engine tests run, then the valid case and at least one rule break pass
- Given a valid proposal, when it is stored, then the row is `pending` with changes, lines and base version, and the card shows only the changed lines
- Given a rule break, when it is handled, then the row is `discarded` with the reason, no card shows, and the explanation bubble is shown
- Given a demo user and the C9 message, when it is sent, then the card shows the reduced sets for the demo user's week
- Given any proposal, then the plan version is unchanged

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent).
- `applyChanges` returnerer de endrede dagene (`DayChange`), ikke ferdige linjer: tekstene lages i `plan/changes.ts` med den eksisterende `changeLines`, fordi norske øvelsesnavn og dagnavn hører til plan-snittet. Endringene i motoren ligger i `shared/engine/changes.ts`; R2/R3 for endrede uker er en egen `scheduleProblem` som bruker de samme konstantene som `validateWeek` (som er uendret).
- `exclude_days`: øktene på dagene fjernes, og den første som får plass flyttes (langturen prøves først, så resten etter dato). Profil D «borte torsdag–søndag» gir derfor mandag, tirsdag (flyttet lett løpetur) og onsdag, fordi langturen ikke får plass ved siden av onsdagens harde løpetur (R3).
- Strukturert utdata: JSON-skjemaet lages med `z.toJSONSchema`; `oneOf` blir `anyOf`, og `maxItems`, `minLength`, `maxLength` og `minItems` over 1 fjernes (`toModelSchema`). Zod sjekker grensene etterpå.
- `fullSets`/`fullDistanceKm` lagres i den eksisterende JSON-en i `version_session`, så ingen ny kolonne trengs. `generateNextWeek` kopierer fulle verdier (lukker åpent punkt fra 2.5).
- `readCurrent` i `replan.ts` er eksportert og gjenbrukt. `logging.api.getLoggedSlotIds` er ny.
- E2E bruker demoprofil D, fordi den alltid har en løpetur i dag eller senere i uka; profil A og B har ikke det alle ukedager.
- Lokalt: lint, typesjekk, format, `next build` og 315 tester er grønne. Integrasjon og Playwright kjører i CI (ingen Docker lokalt).

## Spec Change Log

- 2026-11-29 (kodegjennomgang av Epic 4, [code-review-epic-4.md](code-review-epic-4.md)): «høyst én flyttes» presisert. Får ikke langturen plass, prøves neste økt i prioritert rekkefølge, og den første som får plass flyttes. Teamet valgte å beholde koden, fordi brukeren da beholder én økt i stedet for null. `swap_exercise` bruker nå bare samme mønster, og `exclude_days` med bare passerte dager gir forklaringen om passerte dager.

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Perl-redigeringer satte tekst øverst i `changes.ts` og typene i `plan.ts` ble ikke endret | medium | typesjekken feilet | patch: rettet med Edit før commit |
| Testen «ingen alternativ øvelse» var betinget og kunne hoppe over påstanden | low | `if (fallbackFree)` | patch: fast oppsett (knebøy uten fallback) og ubetinget påstand |
| Navnet modellen oppgir i `swap_exercise` gjentas i forklaringen | low | `CHANGE_REASONS.noExercise(name)` | rejected: Zod begrenser lengden til 100 tegn, og teksten vises bare for brukeren selv |
| Langturen flyttes ikke i Appendix C-scenariet «borte torsdag–søndag» | low | R3 stopper langtur ved siden av onsdagens harde løpetur | rejected: R3 går foran; høyst én økt flyttes, som scenariet krever |
| Integrasjon og E2E er ikke kjørt lokalt | medium | ingen Docker | defer til CI: må være grønne før merge |

## Design Notes

The engine works on the stored week and a context `{ profile, exercises, today, loggedDates, excludedDates }`, so the coach and 4.3's approval compute the same result. A reduced session keeps its full value in the stored JSON (`fullSets` on each exercise, `fullDistanceKm` on the run); the week view shows the reduced value, and the next week copies the full one.

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
