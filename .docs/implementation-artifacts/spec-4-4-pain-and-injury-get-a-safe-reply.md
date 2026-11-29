---
title: 'Story 4.4: Pain and injury get a safe reply'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'f6d2bb004c8234fe04a06554c27530cb74cad4ac'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
  - '{project-root}/.docs/implementation-artifacts/spec-4-3-approve-or-reject-a-proposal.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A message about pain or symptoms goes to the model like any other, which may answer with advice or a plan change. The app must never give medical advice or change the plan by itself (FR13, R11, NFR4).

**Approach:** `classifyMedical` in `coach` is a deterministic match against two Norwegian word lists, run before any provider. On a match the fixed R11 reply is shown in a muted `chat-bubble-pain` and nothing is sent anywhere. For pain with a recognised body part that has an exercise in the coming sessions, code asks «Vil du bytte øvelse?»; «Ja, bytt» creates an ordinary swap proposal (4.2) that the user approves or rejects (4.3).

## Boundaries & Constraints

**Always:**
- **R11 text, verbatim:** «Vi kan beklageligvis ikke bistå med medisinsk rådgivning. Anbefaler deg å ta kontakt med legen eller annen hjelp for videre oppfølging.»
- **Word lists** (`coach/medical.ts`, matched on the lower-cased message, written and reviewed in this PR):
  - acute symptoms, for example: brystsmerte, vondt i brystet, besvim, svimmel, tung pust, pustebesvær, får ikke puste, lammelse, lam i, nummen, hjertebank, bevisstløs, kramper.
  - pain or injury, for example: vondt, smerte, skade, skadet, forstuet, forstrekk, strekk, betent, hoven, brudd, verker, prolaps.
  - body parts mapped to the library's primary muscles: kne → quadriceps, hamstrings · rygg/korsrygg → lower back · skulder → shoulders · legg/ankel/akilles → calves · hofte/sete/rumpe → glutes · lår → quadriceps, hamstrings.
- **Result:** `none`, `acute`, or `pain` with the body part or null. Acute wins over pain.
- **Order in the chat:** after the message is stored and before the daily limit and any provider. A medical message is not counted and never reaches a provider; the plan is unchanged.
- **Swap offer:** only for `pain` with a body part and no acute word, when an unlogged strength session from today has an exercise whose primary muscles match; the first such exercise is offered. «Vil du bytte øvelse?» follows in the same muted style with «Nei» and «Ja, bytt» (`button-secondary`). «Nei» stores the answer and changes nothing. «Ja, bytt» stores the answer and adds a coach bubble with a `swap_exercise` proposal for that exercise (pending card, or the rule-break explanation). Answering twice has no extra effect (NFR9).
- **Live:** the structured result gets `medicalCondition: boolean`; `true` drops the whole result (reply and changes) and shows the R11 reply with no swap offer.
- **Storage:** migration 0010 adds to `coach_message`: `kind` (`text` | `medical`, default `text`), `swap_exercise` (the offered exercise's Norwegian name, or null) and `swap_answer` (`yes` | `no` | null). The stored chat shows the pain bubble, the offer and its answer again after a reload.
- `chat-bubble-pain`: background surface, 1 px muted border, text colour, no accent, no exclamation marks, not red.

**Never:**
- No diagnosis, no advice and no automatic plan change, and load is never adjusted from pain (R11).
- The medical message text is never logged or sent to the model.
- No new demo recordings (4.5).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Knee | «Det gjør vondt i kneet», squat this week | R11 + «Vil du bytte øvelse?» | N/A |
| Chest | «Jeg har brystsmerter» | R11 only | N/A |
| Back, no match | «Jeg har vondt i ryggen», no deadlift in the coming sessions | R11 only | N/A |
| No medical words | «Jeg er sliten i dag» | not caught, provider as before | N/A |
| Ja, bytt | offer open | pending swap card | rule break → explanation |
| Nei | offer open | answer stored, plan unchanged | N/A |
| Answer twice | same offer | one answer, one proposal | N/A |
| Live flag | `medicalCondition: true` | R11 only, result dropped | N/A |

</frozen-after-approval>

## Code Map

- New `src/features/coach/medical.ts` -- word lists, body-part map, `classifyMedical`, `R11_REPLY`, pure `offeredExercise(bodyPart, upcoming)`.
- `src/features/plan/changes.ts` -- add `upcomingExercises(userId, now)`: exercises (id, Norwegian name, primary muscles) in unlogged strength sessions from today, reusing `compute`'s context (`readCurrent`, `getLoggedSlotIds`). Export from `plan.api`.
- `src/features/coach/chat.ts` -- classify before the limit; `answer` takes the kind and offer; `swapAnswer(userId, messageId, answer, now)` (new, or in `proposals.ts`); `toReply`/`ChatReply` and `messages.ts` carry `medical`.
- `src/features/coach/actions.ts` -- `answerSwapOfferAction`.
- `src/shared/coach-provider/live.ts` -- `medicalCondition` in the schema and result; `types.ts` `CoachReply` gets `medicalCondition`. Demo returns `false`.
- `src/shared/db/schema/coach.ts` + migration 0010.
- UI: `components/coach-chat.tsx` (pain bubble, offer, answer → append the new bubble).
- Tests: `tests/coach/medical.test.ts` (the four AC messages, acute wins, body parts, offered exercise), `tests/coach/live-provider.test.ts` (flag), `tests/integration/coach.test.ts` (not sent, not counted, plan unchanged, Ja/Nei, twice, Live flag), `tests/e2e/coach.spec.ts` (demo: chest pain shows R11 with no offer, axe).

## Tasks & Acceptance

**Execution:**
- [x] `medical.ts` + `tests/coach/medical.test.ts`
- [x] Migration 0010
- [x] `plan.api.upcomingExercises`
- [x] Chat: classify, offer, swap answer, Live flag + tests
- [x] UI pain bubble and offer + E2E
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml`, architecture deferred item noted as closed in the spec

**Acceptance Criteria:**
- Given a medical message, when it is sent, then the R11 reply shows in the pain bubble, no provider is called, it is not counted, and the plan is unchanged
- Given pain with a matching exercise, then «Vil du bytte øvelse?» shows with «Nei» and «Ja, bytt»
- Given «Ja, bytt», then a swap proposal card shows and is approved or rejected as in 4.3
- Given the Live result has `medicalCondition: true`, then only the R11 reply shows

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent).
- Arkitekturens utsatte punkt «The medical word list and body-part map» er lukket: listene og kartet ligger i `src/features/coach/medical.ts` med tester i `tests/coach/medical.test.ts`, og gjennomgås i denne PR-en.
- Ordene matches som stammer i den små-bokstaverte meldingen, så «besvimte» treffer «besvim». Rygg kartlegges bare til «lower back» (markløft), siden radene i biblioteket har «middle back».
- Klassifiseringen kjører etter at meldingen er lagret og før grensen, så et gjentak med samme request-id fortsatt gir samme svar, og en medisinsk melding telles ikke.
- `answer` er delt i `storeReply` (brukes også av «Ja, bytt») og markering av brukermeldingen. Oppfølgingssvaret etter «Ja, bytt» peker på den medisinske meldingen med `reply_to_id`, så et gjentak finner det igjen.
- Live: `medicalCondition` er påkrevd i skjemaet; i `CoachReply` er feltet valgfritt, og Demo setter det ikke.
- E2E bruker den akutte meldingen (fast resultat); tilbudet og «Ja, bytt» dekkes av integrasjonstester med fast klokke.
- Lokalt: lint, typesjekk, format, `next build` og 334 tester er grønne. Integrasjon og Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Stammer som «legg» og «strekk» kan treffe vanlige ord («legge», «strekke») | low | substring-match | rejected: kroppsdel og smerte må begge treffe for tilbud, og et falskt treff gir bare det trygge faste svaret |
| «vondt» alene gir det faste svaret også for «vondt å rekke det» | low | bredt ord | rejected: bevisst forsiktig; heller ett fast svar for mye enn medisinsk råd |
| Et node-skript la medisinsk-kodeblokken i en løs `{ }`-blokk i `storeReply` | low | uvanlig kodeform | patch: blokken fjernet før commit |
| Integrasjon og E2E er ikke kjørt lokalt | medium | ingen Docker | defer til CI: må være grønne før merge |

## Design Notes

The E2E uses the acute message, which always gives the same result; whether a knee message gets an offer depends on the demo user's sessions left this week, so the offer and «Ja, bytt» are covered by integration tests with a fixed clock.

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
