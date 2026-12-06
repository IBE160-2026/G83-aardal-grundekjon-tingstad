---
title: 'Story 2.7b: Vektveiledning fra forrige program (R13)'
type: 'feature'
created: '2026-12-04'
status: 'done'
route: 'dispatch'
baseline_commit: '8cd7d3a204fb449749da13ff515a8836915c0f4c'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/spec-2-7-the-8-week-strength-program.md'
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** R13 lover at «Ja, nytt program» tar med de loggede vektene, men det skjer aldri: biblioteket har alltid et alternativ for vektøvelser, så alle byttes ut, og vekten følger bare en øvelse som beholdes. Brukeren starter da det nye programmet uten noen pekepinn om hvilken vekt de bør begynne på.

**Approach:** Teamets beslutning 2026-12-04 (Emilie, alternativ C). Nye øvelser velges som før, og planen setter ingen vekt for en ny øvelse (R6). Hver ny vektøvelse husker hvilken øvelse fra forrige program den tar over for (samme bevegelsesmønster) og siste løftede vekt i den. Øvelseskortet viser «I forrige program: <øvelse>, <X> kg» der «Forrige / Anbefalt» vises (Story 3.5), til den nye øvelsen er logget.

## Boundaries & Constraints

**Always:**
- En beholdt øvelse tar fortsatt med sin siste løftede vekt som `load` (som i dag).
- Veiledningen er ren visning. Den setter aldri `load` i planen og fyller aldri vektfeltet på forhånd. Den nye øvelsen kan kreve en helt annen vekt, og R6 sier at startvekten er den brukeren logger første gang.
- Veiledning gis bare når den nye øvelsen ikke er kroppsvekt, og den gamle øvelsen med samme mønster har en logget vekt (`latestLoads`).
- Veiledningen vises bare så lenge øvelsen ikke er logget før (`lastTime === null`). Etter første logging tar «Forrige / Anbefalt» over.
- Den lagres i `version_session.exercises` (JSON). Ingen migrasjon. Gamle rader uten feltet fungerer som før.
- Ren motor (AD-2): koblingen gammel → ny øvelse bestemmes i `generateRenewedWeek`, ikke i UI-et.

**Never:**
- Ingen omregning av vekt mellom ulike øvelser (for eksempel en faktor fra knebøy til beinpress).
- Ingen veiledning ved replan (profilendring) eller ved første plan. Bare ved «Ja, nytt program».
- Ingen endring i progresjonen (R6, R12) eller i Uke-visningen.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Byttet vektøvelse | Gammel knebøy 60 kg logget, ny øvelse i squat-plassen er beinpress | Beinpress: `load: null`, `guide: { exerciseId: knebøy, loadKg: 60 }` | N/A |
| Beholdt øvelse | Ingen alternativ, øvelsen er logget med 40 kg | `load: 40`, ingen `guide` | N/A |
| Gammel øvelse aldri logget | Gammel øvelse i samme mønster har ingen vekt i `loads` | Ingen `guide` | N/A |
| Ny kroppsvektøvelse | Ny øvelse er kroppsvekt | Ingen `guide` | N/A |
| Flere gamle i samme mønster | To gamle øvelser med samme mønster har vekt | Første i `previousExerciseIds`-rekkefølge som har vekt; deterministisk | N/A |
| Fallback-mønster | Plassen fylles fra `PATTERN_FALLBACK` | Mønsteret til den valgte øvelsen brukes for å finne den gamle | N/A |
| Visning første gang | `guide` satt, `lastTime` null | «I forrige program: Knebøy, 60 kg» over førstegangs-hintet | N/A |
| Visning etter logging | `lastTime` satt | Bare «Forrige … · Anbefalt …», ingen veiledning | N/A |

</frozen-after-approval>

## Code Map

- `src/shared/engine/plan.ts` -- `PlannedExercise` (l. 52–65): legg til valgfritt `guide?: { exerciseId: string; loadKg: number }`. `generateRenewedWeek` (l. 259–278) setter i dag `load` fra `loads`; her kobles i tillegg nye vektøvelser til gammel øvelse med samme `pattern` via `previousExerciseIds` + `exercises` (biblioteket) + `loads`. `strengthSessions`/`fillSlots` (l. 424–510) endres ikke. `generateNextWeek` sprer `...e`, så feltet følger med til neste uker; det er greit, siden visningen styres av `lastTime`.
- `src/shared/engine/progression.ts` -- `latestLoads` gir `loads`; uendret.
- `src/features/plan/renewal.ts:96-104` -- kaller `generateRenewedWeek`; uendret (alt som trengs sendes alt inn).
- `src/features/plan/week.ts` -- `SessionDetail.exercises` (l. 47–57) og `getSession` (l. 379–388): legg til `guide: { name: string; loadKg: number } | null`, navnet fra `library…nameNo`.
- `src/app/(okt)/okt/[slotId]/[exerciseId]/page.tsx` -- henter `guide` fra `session.session.exercises` som `recommended`, og sender den til `ExerciseLogger`. `firstLoad` endres ikke.
- `src/features/logging/components/exercise-logger.tsx` -- ny prop `guide`. Vis linjen når `lastTime` er null og øvelsen ikke er kroppsvekt (l. 160–172), med samme stil som «Forrige». `FIRST_TIME_HINT` beholdes.
- `src/features/logging/api.ts` / `getLoggingSession` -- sjekk at `session.session.exercises` er `SessionDetail.exercises`, så feltet kommer med uten mer.
- `tests/engine/plan.test.ts`, `tests/integration/plan.test.ts` (R13-testen med `vi.mock` av motoren), `tests/ui/` -- tester.
- `.docs/planning-artifacts/prd-flex-pt.md` -- R13 (l. 246), åpent spørsmål (l. 223), endringslogg (ny 1.7-rad etter l. 374).
- `.docs/implementation-artifacts/spec-2-7-the-8-week-strength-program.md` -- legg til en merknad under Spec Change Log som peker hit; den frosne blokken i 2.7 endres ikke.

## Tasks & Acceptance

**Execution:**
- [x] `src/shared/engine/plan.ts` -- `guide`-felt og kobling i `generateRenewedWeek`; oppdater doc-kommentarene -- kjernen i endringen
- [x] `tests/engine/plan.test.ts` -- én test per rad i I/O-matrisen for motoren (byttet, beholdt, ikke logget, kroppsvekt, flere i samme mønster, deterministisk)
- [x] `src/features/plan/week.ts` -- `guide` med navn i `SessionDetail` og `getSession`
- [x] `src/app/(okt)/okt/[slotId]/[exerciseId]/page.tsx` + `exercise-logger.tsx` -- send og vis veiledningen
- [x] `tests/integration/plan.test.ts` -- etter «Ja, nytt program» har en ny vektøvelse `guide` med den gamle øvelsens siste vekt, og `getSession` gir navnet
- [x] `tests/ui/exercise-logger.test.ts` (ny, server-render som `week-view.test.ts`) -- linjen vises med `guide` og uten `lastTime`, og ikke med `lastTime` eller kroppsvekt
- [x] `.docs/planning-artifacts/prd-flex-pt.md`, spec 2.7, `.docs/sensorveiledning-sporbarhet.md` -- R13-tekst, endringslogg, sporbarhet

**Acceptance Criteria:**
- Gitt et nytt program der knebøy (60 kg) er byttet ut, når brukeren åpner den nye squat-øvelsen første gang, så står «I forrige program: Knebøy, 60 kg», og vektfeltet er tomt.
- Gitt samme øvelse etter første logging, når brukeren åpner den neste gang, så vises «Forrige / Anbefalt» og ikke veiledningen.
- Gitt eksisterende planer uten `guide`, når de leses, så oppfører alt seg som før.

### Review Findings

Review 2 (Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor), 2026-12-04, of `8cd7d3a..d19b97d`. Each finding was checked against the code on `main` at `78c0407`. 27 findings: 5 fixed on `chore/code-review-story-2.7b` (`e099bb2` the test, which fails without the guard; `056a560` the order and the comment; `387ad0c` case M6; the status in this commit), 22 rejected in 18 lines below, none deferred.

- [x] [Review][Patch] **Spec and sprint status disagree on the story's status.** The spec says `done`, but `sprint-status.yaml` still has `2-7b-r13-load-guidance: review`, after PRs #81 and #82 were merged. [`.docs/implementation-artifacts/sprint-status.yaml:55`]
- [x] [Review][Patch] **No test catches a kept exercise getting a guide.** The `!avoid.has(e.exerciseId)` condition can be deleted and every test still passes. The only kept-exercise test logs the kept exercise at 40 kg, so `load === null` is false and the check never runs. Without the guard, a kept exercise that was never logged would show «I forrige program: <another exercise>». [`src/shared/engine/plan.ts:295`, `tests/engine/plan.test.ts:817`]
- [x] [Review][Patch] **Which old exercise becomes the guide depends on database row order.** `guideFor` takes the first match in `previousExerciseIds`. `currentExerciseIds` builds that list from a query without `ORDER BY`. With two old exercises in one pattern, both with a logged load, Postgres decides which one is named. The matrix row "Flere gamle i samme mønster" requires this to be deterministic. [`src/features/plan/renewal.ts:38-56`]
- [x] [Review][Patch] **The caller's comment says loads only carry over to kept exercises.** The comment above `loads: latestLoads(...)` still says the loads are for kept exercises. They now also drive the guide. [`src/features/plan/renewal.ts:100`]
- [x] [Review][Patch] **Nothing replaces the deferred end-to-end check of the guidance on the real page.** Manual case M6 (the 8-week program) does not check that «I forrige program: …» appears after «Ja, nytt program» and disappears after the first logging. [`.docs/implementation-artifacts/manuell-testplan.md:79`]

**Rejected**

- `low` The page that passes `guide` to the card has no test (VG). Already deferred in `deferred-work.md` during review 1 (#2).
- `low` A required `guide` prop does not stop a caller from passing `null` (VG). Same gap as the line above.
- `low` No guidance when the logged old exercise was swapped out of the latest week (ECH). The frozen block ties guidance to `previousExerciseIds`; widening it is a new rule.
- `low` Two new exercises in one pattern share the first old exercise's guide (ECH, AA). This is the matrix row "Første i `previousExerciseIds`-rekkefølge"; changing it means changing the spec.
- `false` `recommended` is hidden while a guide is shown (ECH). `guide` is only set when `load` is null, and the next week only sets a load after a log, when `lastTime` is set and «Forrige / Anbefalt» takes over.
- `low` `guide` is copied to every later week and never removed (ECH, AA, BH). Accepted in the Code Map and in review 1 (#3); display is gated by `lastTime`.
- `low` The commit says "the replaced exercise", but the link is by pattern (ECH). Wording only; the spec defines the link by pattern.
- `low` Story 2.7b has no own story in `epics.md` (BH). It is folded into the 2.7 AC on purpose, with a pointer to 2.7b.
- `low` The requirement change skipped `bmad-correct-course` (BH). The PRD was updated to v1.7 with a change-log row and the team decision.
- `false` The core-flow row in the traceability file says "PRD v1.5" (BH). That refers to the FRs, which did not change in v1.7.
- `low` The integration test logs every old exercise at 22.5 kg, so a wrong pattern match would pass (BH). The engine tests pin the pattern link; the integration test checks the wiring.
- `low` AC 3 (old rows without `guide`) has no explicit test (BH). Every other integration test reads rows without `guide`, and the UI test renders `guide: null`.
- `false` No test that the guide is hidden once the exercise is logged (BH). `tests/ui/exercise-logger.test.ts` renders the card with `lastTime` set and a guide, and checks the guide is not shown.
- `low` The guidance line is not linked to the weight field with `aria-describedby` (BH). It is read in order above the field, like «Forrige / Anbefalt», which is not linked either; linking it needs a new prop on `Stepper`.
- `low` The UI test does not check a decimal load such as 22,5 (BH). `formatKg` is shared with «Forrige» and tested there.
- `low` The Verification section does not list `format:check` or e2e (BH). The fix edits the spec under review.
- `low` The Code Map uses line numbers that are now stale (BH). The fix edits the spec under review.
- `false` The diff has no session log (BH). The logs were left out of the review diff; the story's log is `.logs/emilie-tingstad/985-2026-12-04-11-37-23-story-2-7b-r13-vektveiledning.md`.

## Implementation Notes

- `guide` settes bare når den nye øvelsen ikke er beholdt (`previousExerciseIds`), ikke er kroppsvekt og ikke har `load`. Koblingen bruker mønsteret til den valgte øvelsen, så en plass fylt fra `PATTERN_FALLBACK` finner gammel øvelse i fallback-mønsteret.
- Fallback-testen bruker et bibliotek uten tåhev og to ekstra syntetiske vektøvelser for ett bein, fordi det ekte biblioteket bare har kroppsvektalternativer der.
- Ingen endring i Uke-visningen eller progresjonen; `generateNextWeek` sprer `...e`, så `guide` følger med til senere uker, men vises ikke etter første logging.
- Lokalt: `tsc`, lint, `format:check` og hele Vitest-suiten (583 tester, med Postgres) er grønne.

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (Blind Hunter, Edge Case Hunter, Verification Gap), 2026-12-04.

| # | Lag | Funn | Verdikt | Begrunnelse | Rute |
|---|-----|------|---------|-------------|------|
| 1 | VG, BH | Ingen test av at `guide` følger med til uke 2 via `generateNextWeek` | medium | Fra laget, forhåndsverifisert: alle `guide`-tester stopper ved fornyelsesuka | patch |
| 2 | VG | Ingen test går gjennom `page.tsx` | low | Fra laget; koblingen er to linjer og begge sider er testet | defer (deferred-work.md) |
| 3 | VG, BH, ECH | Coach-bytte (`swap_exercise`, `swap_to_bodyweight`) beholder `guide` | low | `alternative(planned.pattern …)` gir en øvelse i samme mønster, så veiledningen er fortsatt sann; hjemmeøvelser er kroppsvekt, og der skjules linjen. Sjelden, og en rettelse krever ny regel | reject |
| 4 | BH | Veiledningen vises fortsatt mens første økt pågår (etter sett 1) | false | Den frosne blokken velger `lastTime === null` som grense, som «Forrige» bruker; feltet har da allerede brukerens egen vekt | reject |
| 5 | BH | `epics.md` Story 2.7 AC sier fortsatt «loads carried over» | medium | Bekreftet på l. 611 og 623; motsier PRD v1.7 | patch |
| 6 | BH | Spec-en er ikke i diffen | false | Den er utracket bare fordi ingenting er committet ennå; den committes med endringen | reject |
| 7 | BH | Testene er ført i feil rad i sporbarhetsfila | low | Bekreftet; direkte flytting av tekst | patch |
| 8 | BH | Branchen mangler story-ID 2.7b | low | Bekreftet mot CLAUDE.md; ikke pushet, så navnet kan endres | patch (omdøpt til `feat/story-2.7b-r13-vektveiledning`) |
| 9 | BH | Teksten kan leses som anbefalt vekt | false | Teksten er valgt av brukeren og står i den frosne blokken | reject |
| 10 | BH | Testene avhenger av faste øvelses-id-er og bare `sessions[0]` | low | Biblioteket er fast og valget deterministisk; en endring i biblioteket skal få testene til å feile | reject |
| 11 | BH, ECH | Rå id kan vises hvis øvelsen forsvinner fra biblioteket | low | Samme fallback som øvelsesnavnet bruker i dag; biblioteket er statisk i koden | reject |
| 12 | BH | PRD 1.7 sier «never carried over», men beholdte øvelser tar med vekt | low | Bekreftet; direkte omformulering | patch |
| 13 | BH | `guide`-propen er valgfri med standardverdi | low | Bekreftet; en glemt prop gir ingen typefeil. Direkte rettelse | patch |
| 14 | ECH | Omplanlegging (profilendring) eller ny uke uten treff mister `guide` før første logging | low | Sjelden; spec-en sier ingen veiledning ved replan, og en rettelse krever ny overføringslogikk | reject |
| 15 | ECH | Veiledningen kan peke på en gammel øvelse som også er beholdt | low | Teksten «I forrige program: X» er fortsatt sann | reject |
| 16 | ECH | Siste vekt 0 kg gir «0 kg» som veiledning | low | Krever at brukeren logger 0 kg med reps; sjelden, og en rettelse er en ny vakt | reject |
| 17 | ECH | Feilformet `guide` i JSON gir «NaN kg» | false | Bare motoren skriver feltet, alltid med tall | reject |

## Design Notes

PRD R13 ny tekst (forslag): «… picks new exercises where the library has alternatives (R5). A kept exercise carries its logged load over. A new exercise starts without a load (R6), but its card shows the load last lifted in the exercise it replaces (same movement pattern) as guidance until it is logged.»

## Verification

**Commands:**
- `npx tsc --noEmit` -- ingen feil
- `npm run lint` -- ingen feil
- `npx vitest run` -- alle tester grønne (Postgres `db` må kjøre for integrasjonstestene)
