---
title: 'Story 2.6: Edit my profile and running goal'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: 'd775f0d3a7e87ea0aab217e6c7fee5363f40f1dc'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After onboarding the profile cannot be changed, so the plan cannot follow a new week, a new place to train or a new running goal (FR3).

**Approach:** Profil shows a summary and «Rediger profil» (`/profil/rediger`), a single page with the onboarding controls for the chosen focus. Saving opens a confirmation dialog with the engine's before → after lines. Confirming saves the profile through `profile` and calls `plan.api.replanFromToday`. That call either creates a new version of the current week from today, or, for a new focus or running goal, starts a new program (AD-7, R13).

## Boundaries & Constraints

**Always:**
- The fields and validation are the same as in onboarding: focus; strength → main focus, experience, sessions, place to train; running → goal, sessions, longest run.
- The server validates with Zod and returns plain-text messages. The user id comes only from the session.
- A pure engine function `replanWeek({ current, profile, exercises, today, fastShortRunKm })` keeps every session dated before today unchanged. From today on it builds the starting content from the new profile, like `generateFirstWeek` from today. **Decision 2026-11-28 (user):** while the program is kept, this week always uses the session count, and so the day pattern, the week already had. The new session count applies from next Monday through `generateNextWeek`, which reads the current profile. The pattern never changes mid-week, so past and new days cannot break R2 or R3. Without logs nothing progresses.
- `changeLines(before, after)` in the engine returns the bokmål lines for the days that change (for example «Tir: Fullkropp → Overkropp», «Lør: Langtur 3 km → 4 km»), with exercise changes as «Tir: Knebøy → Knebøy med strikk». **Decision 2026-11-28 (user):** the dialog shows only these plan lines, as on the coach's proposal card (UX F6), and not the profile fields. No lines means «Ingen endringer i planen denne uka.». If the session count changed, the dialog adds «Nytt antall økter gjelder fra neste uke.».
- Keeping the program gives one new version (`version + 1`, `currentVersion` moved) in one transaction. Session slots dated before today keep their id and content. Unlogged slots from today are reused in date order. A new slot is made only for an extra session. A slot with no session in the new version gets no row.
- A new focus or a new running goal sets the old program `is_current = false` and creates a new program from today, with a first week from today (AD-13).
- Double submits and stale forms are handled: the action carries the version it was built on and is rejected as stale if that version is not current, so two submits make one change. Saving an unchanged profile changes nothing.
- The dialog uses the existing `Dialog` (UX-DR13). The text is «Planen for resten av uka lages på nytt. Loggede økter beholdes.», with «Avbryt» (changes nothing) and «Bekreft».
- Bokmål, design tokens, WCAG 2.2 AA, 320 px.

**Never:**
- No migration unless the version pointer cannot express this.
- No progression.
- No week-9 card (2.7).
- No change marker on Uke (FR15).
- No editing of email or password.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 3 → 4 sessions on Wednesday | week Mon/Wed/Sat, today Wed | this week unchanged (Mon/Wed/Sat full body, no new version); next week 4 sessions; the dialog says it applies from next week | N/A |
| Gym → home on Monday | strength, today Mon | every session from Mon has home exercises; v2 | N/A |
| Longest run changed | running, same goal | new distances from today; same program | N/A |
| New focus | strength → running | new program from today, week count 1 | N/A |
| New running goal | 5k → 10k | new program from today | N/A |
| Unchanged | same answers | nothing created | N/A |
| Double submit / stale | two posts with the same base version | one new version | second gets «stale»: «Planen er allerede endret. Last siden på nytt.» |
| Invalid | sessions 7, unknown goal, km «abc» | nothing saved | plain-text message as in onboarding |

</frozen-after-approval>

## Code Map

- `src/shared/engine/plan.ts` -- add `replanWeek` and `changeLines`. Reuse `generateFirstWeek` (from today), `startingRunDistances`. `validate.ts` `validateWeek(plan, { from })` checks the days from today in the tests.
- `src/features/plan/week.ts` -- `ensureCurrentWeek` and `previousWeek`/`toPlannedSession` (Story 2.5) show how a week is read and stored. Add `replanFromToday(userId, profile, now, baseVersion)` and `previewReplan(userId, profile, now)` (lines plus the base version). Export them from `api.ts`.
- `src/features/profile/profile.ts` `saveProfile`, `schemas.ts` -- the profile is validated here. Add `features/profile/edit.ts` + an action that validates, saves and calls `plan.api`. `profile` may import `plan.api` (onboarding already does this the other way round; check that ESLint boundaries allow it).
- `src/features/onboarding/schemas.ts` `answersSchema`, `toProfile`, `parseKm`, `MESSAGES` and `components/onboarding-flow.tsx` (`Group`, `Choices`, `ChoiceCard`, `NumberChip`, `InputField`) -- reuse them; move the shared parts to `profile` if the import direction requires it.
- `src/shared/ui/dialog.tsx` -- confirmation dialog. `src/app/(app)/profil/page.tsx` -- summary + «Rediger profil»; new `profil/rediger/page.tsx`.
- `tests/engine/plan.test.ts`, `tests/integration/plan.test.ts`, `tests/integration/onboarding.test.ts` (harness), `tests/e2e/onboarding-helper.ts`.
- UX: `mockups/key-profil.html` L104-L122, `EXPERIENCE.md` L45-L46, L286.

## Tasks & Acceptance

**Execution:**
- [x] `src/shared/engine/plan.ts` + `tests/engine/plan.test.ts` -- `replanWeek` (from Mon/Wed/Sun, past kept, the session count of this week kept, validator passes) and `changeLines` -- AC 3
- [x] `src/features/plan/week.ts`, `api.ts` + `tests/integration/plan.test.ts` -- `previewReplan`, `replanFromToday` (new version, slot reuse, past kept, stale, unchanged, new program for focus and goal) -- AC 2, 3, 4
- [x] `src/features/profile/` edit schema, action and tests -- validation, double submit -- AC 4
- [x] `src/app/(app)/profil/page.tsx`, `profil/rediger/page.tsx`, edit form + dialog -- AC 1, 2
- [x] `tests/e2e/profile-edit.spec.ts` -- edit sessions, confirm, Uke shows the new days, Avbryt changes nothing, axe, 320 px -- AC 1, 2
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- status -- CLAUDE.md

**Acceptance Criteria:**
- Given Profil, when «Rediger profil» opens, then the current answers are filled in with the onboarding controls, and a running user can choose a new goal
- Given a changed form, when the user saves, then the dialog shows the before → after lines, the fixed text, «Avbryt» and «Bekreft», traps focus, and «Avbryt» leaves the profile and plan as they were
- Given a confirmed change, when Uke opens, then it shows the new version: past days unchanged, days from today per the new profile
- Given the edit action, when it is sent twice, with a stale version or with invalid values, then at most one change is made and errors come back as plain text

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Commits: `6329d98` (motor), `63b7410` (plan.api), `4f72094` (felles svar og skjemadeler), `81c294d` (profile-redigering), `7798e9a` (Profil, Rediger profil og dialog).
- Motoren returnerer endrede dager som data (`changedDays`), og plan-slicen lager de norske linjene (`changeLines` i `features/plan/view.ts`). Dermed ligger øktnavnene ett sted, og motoren holder seg fri for UI-tekst.
- Ukas antall økter leses av den lagrede uka (`inferSessionsPerWeek`: dagene og malene fra start), ikke av profilen. Etter en endring av antall økter midt i uka står profilen på det nye tallet, mens uka har det gamle. Ingen migrering.
- `profile` kan ikke importere `onboarding` (ESLint-grensene), og klientkomponenter kan ikke importere `profile/api.ts` (server-only). Svarvalideringen er derfor flyttet til `features/profile/answers.ts` (onboarding re-eksporterer den), og fieldset, valgliste og svaralternativer er flyttet til `shared/ui`.
- Rekkefølgen er at `plan.api.replanFromToday` kjører først (med låst plan-uke og sjekk av versjonen), og profilen lagres etterpå. En foreldet endring lagrer dermed ingenting.
- Etter «Bekreft» går brukeren til Uke for å se den nye planen.
- Lokalt: lint, typesjekk, format, `next build` og 193 tester er grønne. Integrasjonstestene og Playwright kjører i CI (ingen Postgres lokalt).

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Commit `4f72094` kompilerer ikke alene, fordi eksporten i `profile/api.ts` kom i neste commit | low | `onboarding/schemas.ts` importerer `ANSWER_MESSAGES` før den eksporteres | rejected: grenen kompilerer i sin helhet, og omskriving av historikk krever interaktiv rebase |
| To ulike samtidige endringer som begge lar planen stå uendret, lagrer begge profilen (siste vinner) | low | Begge gir `unchanged` uten ny versjon og lagrer profilen | rejected: utfallet er riktig profil og uendret plan |
| Modulsyklus profile/api → edit → plan/api → week → profile/api | false | Importene brukes bare inne i funksjoner; `next build` og testene går | rejected |
| Gamle programmets resterende økter denne uka ligger igjen etter nytt program | false | De hører til det gamle programmet og vises ikke (Uke leser gjeldende program), og historikken trenger dem i Epic 3 | rejected |
| Database- og E2E-testene har ikke kjørt lokalt | medium | Ingen Postgres eller Docker | defer til CI: må være grønn før merge |

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass (no Postgres locally)
