---
title: 'Story 3.6: The finished-session popup'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '99b828714c3d855545e69c86a810615cc214bb72'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After «Fullfør» the app goes straight to Uke. The user gets no summary, no encouragement and no celebration of the running goal (FR17).

**Approach:** «Fullfør» goes to `/okt/[slotId]/ferdig`. It shows `popup-done` as a modal with the heading, a summary line, a motivational message that compares with last time, a quote from a fixed English list, the running-goal celebration once, and «Neste økt: [dag], [økt]». «Ferdig» goes to Uke.

## Boundaries & Constraints

**Always:**
- **Heading:** «Bra jobba, [navn]!» with the name from `account.api.getDisplayName(userId)`. Registration does not ask for a name today, so it is usually «Bra jobba!».
- **Summary line (text):**
  - Strength: «N øvelser · M sett · Fullført | Delvis fullført | Ikke fullført». A set counts with reps ≥ 1, and the status comes from the engine (3.3).
  - Run: «5,2 km · 31:05 · 5:59 min/km» (3.5 `formatPace`).
- **Motivational message** from a pure function `motivationMessage(current, previous)` in `src/shared/engine/motivation.ts`, in an accent-bordered field:
  - Strength: the exercise with the largest load increase over its previous session gives «Du løftet X kg mer i [øvelse] enn sist. Sterk økt!». Same load gives «Like sterkt som sist. Stabilt og bra!».
  - Run: the same run type longer gives «Du løp X km lenger enn sist. Sterk økt!». The same distance gives «Like langt som sist. Bra jobba!».
  - Less than last time: «Bra jobba! Hver økt teller.»
  - First time (no previous session of that exercise or run type): «Bra jobba! Du er i gang.»
  - Numbers use a decimal comma, and the exercise name is lowercased.
- **Quote:** one at random from a fixed list of 24 short, original English lines in `src/features/logging/quotes.ts`, with `lang="en"` on the element and no language-model call.
- **Running goal:** shown only when this finish reached the goal (`finishSession` returns `goalReached`, passed to the page as `?mal=1` and checked against `program.running_goal_reached_on`). The text is «Du klarte X km! Vil du sette et nytt mål? Du finner det under Profil.», with X = the goal distance (5, 10 or 21,1).
- **Next session:** the next planned session after today this week, as «Neste økt: [dag], [økt]». If there is none: «Neste ukes plan kommer mandag.».
- **Modal:** the shared `Dialog` is open on arrival, with title and description, and it traps focus. «Ferdig» (primary) and Escape go to Uke, and it never closes by itself. Everything is text, and nothing is animated (confetti is 3.8).
- **Access:** only for the user's own finished session. Otherwise the user goes back to `/okt/[slotId]`. An auto-finished session never comes here (FR7).
- Bokmål apart from the quote, design tokens, WCAG 2.2 AA, 320 px and 200 % text.

**Never:**
- No confetti (3.8).
- No language model.
- No new tables.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Heavier | squat 20 → 22,5 kg | «Du løftet 2,5 kg mer i knebøy enn sist. Sterk økt!» | N/A |
| Equal | same loads | «Like sterkt som sist. Stabilt og bra!» | N/A |
| Lighter | 20 → 17,5 | «Bra jobba! Hver økt teller.» | N/A |
| First | no previous | «Bra jobba! Du er i gang.» | N/A |
| Run longer | long 3 → 3,5 km | «Du løp 0,5 km lenger enn sist. Sterk økt!» | N/A |
| Goal reached | 10k, first run ≥ 10 km | celebration «Du klarte 10 km! …» | N/A |
| No session left | Saturday finish, nothing after | «Neste ukes plan kommer mandag.» | N/A |
| Not finished / other user | | back to /okt/[slotId] / not found | N/A |

</frozen-after-approval>

## Code Map

- `src/features/logging/actions.ts` `finishSessionAction` -- redirect to `/okt/${slotId}/ferdig` (with `?mal=1` when the goal was reached). `finish.ts` `finishSession` -- return `goalReached` from `recordFinishedSession`.
- `src/features/logging/` -- add `summary.ts` (`getFinishedSummary`: status, counts, run values, previous loads per exercise and the previous distance of the run type, reusing `previousSets` from 3.5 and `getFinishedLogs`) and `components/finished-popup.tsx` (client, the `Dialog`).
- `src/shared/engine/motivation.ts` + `logs.ts` (`strengthStatus`, `runStatus`, `formatPace`).
- `src/features/account/api.ts` -- add `getDisplayName(userId)`.
- `src/features/plan/` -- the next session after today (`getCurrentWeek` sessions plus `view.ts` `nextSession`, `sessionName`, `dayName`). The goal check reads `program.running_goal_reached_on` (`plan.api.isRunningGoalReached`).
- `src/app/(okt)/okt/[slotId]/ferdig/page.tsx` -- new.
- Tests: `tests/engine/motivation.test.ts` (heavier, longer, equal, first, lighter), `tests/integration/logging.test.ts` (summary, goal flag), and `tests/e2e/strength-log.spec.ts` / `run-log.spec.ts` (finishing goes through the popup, «Ferdig» to Uke, `lang="en"`, axe).
- UX: `EXPERIENCE.md` L72–L79, L115–L117, L146, Flow 1 and Flow 6, `mockups/key-ferdig-okt.html`, `DESIGN.md` popup-done L427.

## Tasks & Acceptance

**Execution:**
- [x] `motivation.ts` + tests -- AC 2
- [x] `quotes.ts` (24 lines) + a test of 20–30 short lines -- AC 3
- [x] `finishSession` returns `goalReached`; `getFinishedSummary`; `getDisplayName`; `isRunningGoalReached` + integration tests -- AC 1, 4
- [x] `ferdig` page and `FinishedPopup`; the action redirects there -- AC 1, 3, 4, 5
- [x] E2E updates and the popup checks -- AC 1, 5
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given a finished session, when the popup opens, then it shows the heading, the summary, the message, an English quote with `lang="en"` and the next session, traps focus, and «Ferdig» leads to Uke
- Given a run that reached the goal, when its popup opens, then the celebration shows, and never again for that goal

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Motor og sitater i `9d427c1`, resten i commitene etter.
- `motivationMessage` ligger i `src/shared/engine/motivation.ts`. Sitatene (24 egne engelske linjer) ligger i `src/features/logging/quotes.ts` med `pickQuote` (tilfeldig, men kan injiseres i tester).
- `logging/summary.ts` `getFinishedSummary` bygger oppsummeringslinjen og meldingen. Forrige løpetur kommer fra `plan.api.previousRun`, og forrige vekt fra `previous` i 3.5.
- `finishSession` returnerer `goalReached`, og handlingen sender til `/okt/[slotId]/ferdig?mal=1`, der siden sjekker `isRunningGoalReached`. `account.api.getDisplayName` gir navnet (vanligvis tomt).
- Kroppsvektøvelser sammenlignes ikke på vekt, så en ren kroppsvektøkt som er logget før gir «Bra jobba! Hver økt teller.».
- Lokalt: lint, typesjekk, format, `next build` og 260 tester er grønne. Integrasjonstestene og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Eksisterende integrasjonstester sammenlignet `finishSession` nøyaktig og fikk nytt felt | medium | Fire `toEqual` med `{ status }` | patch: `goalReached` lagt til i forventningene |
| Template-strenger i en side og en test forsvant ved innsetting via skall | medium | Typesjekken feilet | patch: skrevet på nytt med Write-verktøyet eller en skriptfil |
| Navnet er nesten alltid tomt, siden registreringen ikke spør om navn | low | `user.name` er tomt | rejected: AC tillater overskrift uten navn |
| `?mal=1` kan settes for hånd | low | Parameter i URL | rejected: siden sjekker også at målet faktisk er nådd |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
