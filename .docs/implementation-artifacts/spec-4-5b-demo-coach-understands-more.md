---
title: 'Story 4.5 (del 2): demo-coachen forstår flere formuleringer'
type: 'feature'
created: '2026-12-06'
status: 'done'
baseline_commit: 'e66c6eda92e549ee8fbbfc1e03ff4fcf476d1e8a'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
  - '{project-root}/.docs/implementation-artifacts/spec-4-5-coach-scenarios-work-in-demo-mode.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Demo-coachen svarer bare når meldingen inneholder nøyaktig de frasene som står i README. «Jeg er sliten i dag» eller «Jeg er borte i helga» gir bare standardsvaret, så sensor opplever at coachen nesten aldri forstår (Emilie, 2026-12-06).

**Approach:** Flere nøkkelord per opptak, dager som leses ut av meldingen når noen er borte (også «helga»), «på reise uten treningssenter» som gir hjemmeøvelser, og et standardsvar som foreslår meldinger man kan prøve.

## Boundaries & Constraints

**Always:**
- **Flere nøkkelord:** energi (`sliten`, `trøtt`, `utslitt`, `orker ikke`, `dårlig form`, `slapp`), lite tid (`har bare` + `min`, `travelt`, `kort økt`, `kortere økt`), hjemme (`hjemme`, `ikke på senteret`, `ingen utstyr`, `har ikke utstyr`).
- **På reise** (besluttet 2026-12-06: hele uka, som hjemme): `på reise`, `reiser`, `ikke tilgang`, `hotell` → `swap_to_bodyweight` for hele uka.
- **Borte** (erstatter opptaket for D borte torsdag–søndag): `borte`, `bortreist` → `exclude_days` med dagene i meldingen. Dager som leses: `mandag`–`søndag`, spenn (`torsdag til søndag`, `fra torsdag til søndag`, `torsdag–søndag`) og `helg`/`helga`/`helgen`/`weekend` (lørdag og søndag). «Jeg er borte torsdag til søndag» gir fortsatt torsdag–søndag.
- **Borte uten dager:** coachen ber brukeren skrive dagene i samme melding, med et eksempel, og foreslår ingenting.
- **Standardsvaret** sier fortsatt at demomodus bruker innspilte svar, og at planen er uendret. Det foreslår også meldinger man kan prøve: «Jeg er sliten i dag», «Jeg er borte i helga», «Jeg har bare 30 minutter i dag» og «Jeg er på reise uten treningssenter».
- Medisinske meldinger fanges fortsatt før noen leverandør.
- Tester med flere formuleringer per scenario. README-tabellen oppdateres.

**Never:**
- Ingen endringer i planmotoren, Live-leverandøren eller databasen.
- Ingen oppfølgingsspørsmål som husker forrige melding (besluttet 2026-12-06: for komplisert).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Sliten | profil D, mandag, «Jeg er sliten i dag» | dagens løpetur 25 % kortere | N/A |
| Helg | profil D, mandag, «Jeg er borte i helga» | ingen økter lørdag og søndag, høyst én flyttet | N/A |
| Borte to dager | profil D, mandag, «Jeg er borte onsdag og torsdag» | ingen økter onsdag og torsdag | N/A |
| Borte uten dager | «Jeg skal være borte» | ber om dagene, ingen endringer | N/A |
| Reise | profil B, mandag, «Jeg er på reise og har ikke tilgang til treningssenter» | alle øvelser hjemmeøvelser, like mange økter | N/A |
| Reise, løping | profil D, «Jeg er på reise» | motoren: «gjelder bare styrkeøkter» | regelbrudd vises som før |
| Ukjent | «Hei» | standardsvar med eksempler | N/A |

</frozen-after-approval>

## Code Map

- `src/shared/coach-provider/demo.ts` -- `recordingSchema`, `matchRecording`, `demoProvider`, `DEMO_REPLY`. Utvid skjemaet med valgfri `askDays` (teksten når dager mangler); når den finnes, fylles `days` i `exclude_days` med dagene fra meldingen. Dag-leseren er en ren, eksportert funksjon. Rekkefølgen i `DEMO_RECORDINGS`: borte, to økter, reise, hjemme, energi, lite tid.
- `data/coach-demo/` -- `d-away-thursday-to-sunday.json` → `away.json` (dager fra meldingen); nytt `travel.json`; flere nøkkelord i `d-out-of-energy.json`, `c9-time-limited.json` og `b-gym-closed.json`.
- Tester som sender «sliten» og venter standardsvaret må bruke en melding uten treff («Hva synes du om knebøy?»): `tests/coach/demo-provider.test.ts` L63, `tests/integration/coach.test.ts` L100-105 og L368 (sjekk om demo brukes), `tests/e2e/coach.spec.ts` L7-40 (også `DEMO_REPLY`-konstanten). `tests/coach/medical.test.ts` og `live-provider.test.ts` bruker «sliten» uten demo og skal stå.
- `tests/coach/scenarios.test.ts` -- `scenario()` sender `{ message } as CoachRequest`; legg til de nye formuleringene.
- `tests/coach/live-scenarios.test.ts` -- uendret.

## Tasks & Acceptance

**Execution:**
- [x] `src/shared/coach-provider/demo.ts` + `data/coach-demo/*.json` -- dag-leser, nye opptak, standardsvar
- [x] `tests/coach/demo-provider.test.ts`, `tests/coach/scenarios.test.ts` -- matrisen over, flere formuleringer per scenario, dag-leseren
- [x] `tests/integration/coach.test.ts`, `tests/e2e/coach.spec.ts` -- meldinger uten treff og nytt standardsvar
- [x] `README.md`, `.docs/sensorveiledning-sporbarhet.md` -- tabellen med demomeldinger og sporbarhet

**Acceptance Criteria:**
- Given hver formulering i testene, when den sendes til demo-leverandøren, then riktig opptak treffer og planmotoren godtar forslaget
- Given en melding uten treff, when den sendes, then standardsvaret med eksempler vises, og hvert eksempel i svaret treffer et opptak

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent). Emilie forenklet spec-en før implementeringen: «på reise» gir hjemmeøvelser hele uka (ingen `days` på `swap_to_bodyweight`, ingen motorendring), og coachen husker ikke forrige melding.
- `away.json` erstatter `d-away-thursday-to-sunday.json`. Feltet `daysFromMessage` sier at forslaget er `exclude_days` med dagene i meldingen; et Zod-`refine` krever at opptaket da har tomme `changes`.
- «Sliten» var med vilje *ikke* et nøkkelord i Story 4.5. Testene som brukte «sliten» som melding uten treff, bruker nå «Hva synes du om knebøy?» (`demo-provider.test.ts`, `live-provider.test.ts`, `e2e/coach.spec.ts`). Integrasjonstestene bruker egne falske leverandører og er uendret.
- Lokalt: lint, typesjekk, format og `next build` grønne. Vitest med compose-databasen: 662 bestått, 1 feilet (`logSets`, se Review Triage Log), 1 hoppet over (live). Playwright kjører i CI.

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Live-sjekken sammenlignet med `recording.changes`, som er tom for «borte» | medium | `tests/coach/live-scenarios.test.ts` L103/L116: borte-raden ville alltid vist «nei» | patch: sammenligner nå med demo-leverandørens svar |
| `har bare` + `min` traff «min» som eiendomsord («min egen vekt») | low | understreng-match i `matchRecording` | patch: `minutter`, `0 min`, `5 min`; negativ test lagt til |
| `slapp` traff «slappe av» | low | understreng-match | patch: `meg slapp`, `er slapp`; negativ test lagt til |
| `hjemme` og `reiser` er brede («hjemme fra jobb», «reiser til jobben») | low | gir et forslag brukeren kan avvise; ingenting endres uten godkjenning | rejected: sjeldent, og bredden er hele poenget med endringen |
| Dagnavn matches som understreng («søndagsturen» → søndag) | low | bare innenfor borte-meldinger | rejected: gir riktig dag i praksis |
| Integrasjonstesten for `logSets` feiler | medium | `tests/integration/logging.test.ts:296`, ikke berørt av denne endringen | defer: ført i `deferred-work.md` |

## Design Notes

«Reiser» gir hjemmeøvelser, og «borte» gir ingen økter. «Bortreist» står under borte, slik som før. Borte sjekkes før reise. «Jeg reiser bort i helga» inneholder ikke «borte» og blir reise, siden brukeren nevnte reise. En løper som skriver «på reise», får motorens forklaring om at det bare gjelder styrkeøkter.

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integrasjonstester og Playwright -- expected: pass
