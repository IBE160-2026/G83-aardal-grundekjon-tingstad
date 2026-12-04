# Kodegjennomgang: Epic 3 (Logging og progresjon)

**Dato:** 2026-12-04 · **Utført av:** Emilie Tingstad med Claude Code (`bmad-code-review`) · **Modus:** full, mot `epic-3-context.md` og spec 3.1–3.8

## Hva ble gjennomgått

- **Diff:** `fdc561e..7260ce8` (PR #51–#57 og Story 3.1–3.3, som ble flettet stablet med Story 2.7). `fdc561e` er siste commit i Epic 2, og `7260ce8` er PR #57, siste rettelse i Epic 3.
- **Delt i fire:** uten logger, dokumenter og genererte migreringssnapshots er diffen om lag 6 200 linjer. Den er delt etter lag, ikke etter story, fordi senere storyer har skrevet om filer fra tidligere storyer.
  - **Del 1:** motor og plan (`src/shared/engine`, `src/features/plan`, `tests/engine`), 17 filer og om lag 1 650 linjer.
  - **Del 2:** logging på tjeneren (`src/features/logging` uten komponentene, database, migreringer `0005`–`0007` og demo-seed), om lag 1 740 linjer.
  - **Del 3:** UI (komponentene i `src/features/logging`, sidene i `src/app/(okt)` og `historikk`, `stepper.tsx`, CSS og README), om lag 1 360 linjer.
  - **Del 4:** testene (`tests/integration`, `tests/e2e`), om lag 1 570 linjer.
- **Utelatt:** de genererte migreringssnapshotene i `src/shared/db/migrations/meta/`.
- **Sjekket mot dagens kode:** diffen viser koden slik den var da Epic 3 var ferdig. Epic 4 og gjennomgangene av Epic 1 og 2 har endret den siden. Hvert funn er etterprøvd mot koden på `main` (`7c81fbe`), så funn som senere er rettet, kommer ikke med.

## Hvordan

Fire uavhengige gjennomganger kjørte parallelt. Hver hadde sin egen kontekst og så ikke de andres funn.

| Lag | Oppgave |
| --- | --- |
| Blind Hunter | Leste bare diffen, uten spec eller prosjektkontekst, og lette etter feil og mangler |
| Edge Case Hunter | Grensetilfeller og feilstier, og om commit-meldingenes påstander stemmer |
| Verification Gap | Oppførsel som ingen test ville fange hvis den ble ødelagt |
| Acceptance Auditor | Diffen mot akseptkriteriene og «Always»-reglene i spec 3.3–3.6 og `epic-3-context.md` |

Hvert funn ble etterprøvd i koden før det fikk en dom: `high`, `medium`, `low` eller `false`. Funn med dommen `false` er avvist med begrunnelse. Det samme gjelder `low`-funn som brukere sjelden vil møte, og som det ville kostet mer kompleksitet å rette, og funn der rettelsen er å endre spec-en.

## Del 1: motor og plan

**Resultat:** 1 til beslutning, 9 å rette, 0 utsatt, 26 avvist (etter at like funn fra flere lag er slått sammen). Beslutningen er tatt, og alle 10 funn er rettet på branchen (se «Rettet» under del 1). Diffen er `fdc561e..7260ce8` for `src/shared/engine`, `src/features/plan` og `tests/engine`: 17 filer, 1 625 linjer lagt til og 21 fjernet. Hvert funn er etterprøvd mot koden på `chore/code-review-epic-3-del-1`, som er `main` (`7c81fbe`).

### Til beslutning

- [x] [Review][Decision] **medium: En løpetur som blir fullført ved midnatt, gir aldri løpemålet (R14).** [`src/features/plan/goal.ts:20`, `src/features/logging/finish.ts`]
  - Bare «Fullfør» kaller `recordFinishedSession`. Midnattsregelen (FR7) gjelder når data leses, og ingen jobb skriver noe. En løpetur på minst måldistansen som er lagret, men aldri fullført med anstrengelse, setter derfor aldri `running_goal_reached_on`.
  - Spec 3.3 sier bare at «a finished run calls `recordFinishedSession`». Hva som gjelder for en økt som blir fullført ved midnatt, står ikke der. Caroline har det som åpent punkt fra Story 3.3: «Avklar om en automatisk fullført løpetur skal telle mot løpemålet (R14)».
  - Fra Blind Hunter og Acceptance Auditor.
  - Valg: (a) la også en løpetur som blir fullført ved midnatt gi målet, ved at Uke regner det ut fra loggene når siden leses, slik midnattsregelen gjør, (b) la bare «Fullfør» telle og skrive det i README og spec 3.3, eller (c) utsette.
  - **Beslutning (Emilie):** (a). KI-en anbefalte (a), fordi en lagret løpetur regnes som fullført i resten av appen, og løperen ikke skal miste målet fordi hen glemte et trykk.

### Å rette

- [x] [Review][Patch] **medium: En økt som coachen har redusert (R8), regnes med i progresjonen.** [`src/features/plan/history.ts:56`, `:67`]
  - `programLogs` setter alltid `reduced: false`, med kommentaren «R8 reductions come with Epic 4». Epic 4 lagrer reduksjonen (`fullSets` på øvelsene og `full_distance_km` på løpeturen), men koblet den aldri hit.
  - Motoren hopper over en redusert økt (`progression.ts:69` og `:79`, testet i `progression.test.ts:115`, `:157` og `:348`). Fordi den aldri får vite det, gir en redusert økt med «Lett» eller «Passe» økning, og en tung redusert økt teller mot R12. Demoscenariet «Jeg er helt tom for energi i dag» gir nettopp en slik økt.
  - Funnet under etterprøvingen.
- [x] [Review][Patch] **low: Et sett med 0 reps blir startvekt og vekt til nytt program.** [`src/shared/engine/progression.ts:140`, `:154`]
  - `startingLoad` og `latestLoads` tar første eller siste sett med vekt, også når settet har 0 reps. Vekten starter på den anbefalte, så et sett som ikke ble gjort, kan gi en vekt som aldri ble løftet (R6, R13). Statusen teller bare sett med minst 1 rep (`MIN_COMPLETED_REPS`).
  - Fra Blind Hunter og Edge Case Hunter.
- [x] [Review][Patch] **low: En gammel kommentar om banneret står igjen.** [`src/features/plan/components/week-view.tsx:115`]
  - «Until Epic 3 logs sessions the banner shows the whole week …» står rett over den nye kommentaren og beskriver noe som ikke gjelder lenger.
  - Fra Blind Hunter og Acceptance Auditor.
- [x] [Review][Patch] **low: Testen av selvrapportert lengste tur når aldri reserveverdien.** [`tests/engine/progression.test.ts:329`]
  - Det første tilfellet har en løpetur fra forrige uke, så grensen kommer fra den. I det andre gir beslutningen `keep`, så grensen brukes ikke. Ingen test øker en løpetur uten løpeturer de siste 30 dagene (spec 3.4, Caps).
  - Fra Blind Hunter og Acceptance Auditor.
- [x] [Review][Patch] **low: Ingen test viser at ukegrensen tar tilbake langturen når de korte turene ikke er nok.** [`src/shared/engine/progression.ts:282`]
  - `progressRuns` tar tilbake økningen på de rolige korte turene først og deretter langturen. Testen på linje 269 dekker bare det første steget.
  - Fra Blind Hunter.
- [x] [Review][Patch] **medium: Ingen test viser at loggede vekter følger med til et nytt program.** [`src/features/plan/renewal.ts:101`]
  - `chooseRenewal` sender `latestLoads(await programLogs(...))`. Testene av «Ja, nytt program» (`tests/integration/plan.test.ts:648`, `renewal-action.test.ts:114`) logger ingenting først, så `loads: []` ville også bestått.
  - Fra Verification Gap.
- [x] [Review][Patch] **medium: `previousRun` er bare testet når den ikke finner noe.** [`src/features/plan/history.ts:149`]
  - Den eneste testen av oppsummeringen for en løpetur (`tests/integration/logging.test.ts:613`) har ingen tidligere tur og venter «Du er i gang». En `previousRun` som alltid gir `null`, ville bestått, og pop-upen ville aldri sammenlignet med forrige gang (FR17).
  - Fra Verification Gap.
- [x] [Review][Patch] **low: `isRunningGoalReached` har ingen test.** [`src/features/plan/history.ts:195`]
  - Den bestemmer om pop-upen viser «Du klarte X km!». `recordFinishedSession` er testet (`plan.test.ts:701`), men ingen test leser målet tilbake.
  - Fra Verification Gap.
- [x] [Review][Patch] **low: «Sist: m:ss min/km» på Uke vises ikke i noen test.** [`src/features/plan/components/week-view.tsx`]
  - `tests/ui/week-view.test.ts` bruker alltid `paces: {}` og en styrkeuke. Tallene er testet i `plan.test.ts:849`, men ikke at linja vises.
  - Fra Verification Gap.

### Avvist

**Blind Hunter**

- `false` Rekkefølgen på loggene er ikke sikret: `getFinishedLogs` sorterer på dato og så opprettelse, eldste først (`src/features/logging/history.ts:49`).
- `false` Et sett som logges to ganger, telles dobbelt: `set_log` har en unik nøkkel på økt, øvelse og settnummer (`src/shared/db/schema/logging.ts:73`).
- `false` Tjenerkoden har ingen tester: `recordFinishedSession` er testet i `plan.test.ts:701` og `runPaces` i `plan.test.ts:827`. Hullene som finnes, er tatt med under «Å rette».
- `false` Diffen mangler filene den bruker: ikke en feil i koden. Hvert funn er sjekket mot hele repoet.
- `low` Loggene leses utenfor transaksjonen i `ensureCurrentWeek` og `chooseRenewal`: Postgres lar lesninger gå forbi en åpen transaksjon, og loggene endres ikke av den. Rettelsen krever at `tx` sendes gjennom `logging.api`.
- `low` `previousRun` gjentar spørringen i `runPaces`: ren opprydding. Samme funn som hos Verification Gap.
- `low` `plan` og `logging` importerer hverandre: `epic-3-context.md` tillater begge retningene, og begge går gjennom `api.ts`. Samme funn som hos Acceptance Auditor.
- `low` Navnene i `plan/api.ts` er ikke like de interne: kosmetisk.
- `low` `describeSlots` caster `kind` og øvelsene uten sjekk: verdiene kommer fra egne tabeller som bare motoren skriver til. Samme funn som hos Edge Case Hunter.
- `false` `describeSlots` har ingen fast rekkefølge: `getHistory` beholder loggenes rekkefølge og slår opp øktene i et kart (`src/features/logging/journal.ts:135`). Samme funn som hos Edge Case Hunter.
- `low` Fremgang på kroppsvektøvelser roses aldri: spec 3.6 sammenligner vekt. Rettelsen er å endre spec-en.

**Edge Case Hunter**

- `low` En vektøvelse logget med 0 kg øker aldri vekten: lite sannsynlig, og rettelsen krever en ny regel.
- `low` En vekt under 2,5 kg gir én rep mer hver uke: R6 sier «én rep mer når avrundingen ikke gir økning».
- `low` Et steg tilbake fra 0,5 kg gir 0 kg: lite sannsynlig. Samme funn som hos Blind Hunter.
- `low` Samme øvelse to ganger i én økt gir dobbelt tellede sett: motoren velger én øvelse per plass i malen.
- `low` En økt som er planlagt på nytt etter at den ble logget, får feil planlagte verdier: AD-8 lar loggede økter stå når planen endres (testet i Epic 2 del 2a).
- `low` Flere rolige korte turer med ulik distanse får samme verdi: motoren gir dem samme distanse, og en R8-reduksjon får full distanse tilbake neste uke.
- `low` En styrkeplass i et løpeprogram kan gi løpemålet: et løpeprogram har bare løpeturer.
- `low` `runType` kommer fra den som kaller: begge kallene sender plassens egen løpetype.
- `false` En øvelse med 0 planlagte sett regnes som fullført: motoren planlegger aldri færre enn ett sett, heller ikke med R8.

**Acceptance Auditor**

- `low` Feiringen av løpemålet vises igjen ved ny lasting eller en `?mal=1` skrevet for hånd: `finishSession` sender bare `?mal=1` første gang. Funnet ble avvist i triagen av Story 3.6.
- `low` «Første gang» for en løpetur gjelder bare programmet, mens styrke ser på alle programmer: spec 3.5 sier «in the current program» for løpeturer. Rettelsen er å endre spec-en.
- `low` Loggene har ikke `plannedLoad`, slik spec 3.4 beskriver: utgangspunktet er de planlagte verdiene fra forrige uke, så det virker. Rettelsen er å endre spec-en.
- `false` Ingen test av at neste uke uten logger er uendret: `tests/engine/plan.test.ts:371` og `:465` (Epic 2) kopierer uka uten logger.
- `low` En økt med én uendret og én lettere øvelse gir «Like sterkt som sist»: spec 3.6 sier ikke hva som gjelder. Rettelsen er å endre spec-en.

**Verification Gap**

- `low` `tests/e2e/run-log.spec.ts` hoppes over tirsdag og torsdag: hører til del 4 (E2E-testene).

### Rettet

| Funn | Rettelse |
| --- | --- |
| Løpetur fullført ved midnatt (beslutning D1) | Ny `recordGoalFromLogs` i `src/features/plan/goal.ts`. `getCurrentWeek` kaller den for et løpeprogram uten nådd mål. Den finner den første fullførte løpeturen på minst måldistansen, også en som ble fullført ved midnatt, og lagrer turens dag. Pop-upen med feiringen vises ikke for en slik tur, fordi den aldri ble åpnet. To nye integrasjonstester: en lagret tur på 10 km gir målet fra neste dag, og en på 9,9 km gjør det ikke |
| R8-reduserte økter | `programLogs` setter `reduced` når en øvelse har `fullSets` eller løpeturen har `full_distance_km`. Ny integrasjonstest: coachen reduserer tirsdagens økt, alle sett logges på «Passe», og vekten neste uke er fortsatt 20 kg (22 kg uten rettelsen) |
| Sett med 0 reps | `startingLoad` og `latestLoads` tar bare sett med minst 1 rep. Ny motortest |
| Gammel kommentar | Fjernet |
| Selvrapportert lengste tur | Under rettingen viste det seg at reserveverdien aldri kan begrense en økning: en økning krever en løpetur forrige uke, og den ligger alltid innenfor 30 dager. Testen er skrevet om til det den faktisk kan vise: bare løpeturer fra de siste 30 dagene begrenser, ikke en eldre tur eller den selvrapporterte |
| Ukegrensen på langturen | Ny motortest der de korte turene ikke er nok, så langturen også tas tilbake |
| Vekter til nytt program | Ny integrasjonstest som ser hva «Ja, nytt program» sender til motoren (`generateRenewedWeek` med en spion som kaller den ekte funksjonen). Med dagens bibliotek finner et treningssenterprogram alltid nye øvelser, og hjemmeøvelsene er kroppsvekt. Overføringen av vekt til en beholdt øvelse kan derfor ikke sees fra start til slutt |
| `previousRun` | Ny integrasjonstest: neste mandags rolige tur sammenlignes med forrige mandags rolige tur, ikke med onsdagens raske tur |
| `isRunningGoalReached` | Testen av løpemålet leser det tilbake før og etter |
| «Sist: m:ss min/km» | Ny test i `tests/ui/week-view.test.ts` som tegner en løpeuke og sjekker at linja står på riktig rad |

**Kontroll:**

- Vitest: 574 bestått, 1 hoppet over, mot Postgres fra `docker compose`.
- Playwright `uke`, `run-log`, `strength-log` og `history`: 28 av 30 besto i første kjøring. De to som feilet (`strength-log.spec.ts`, full økt og axe i mørk modus), besto da filen ble kjørt alene (7 av 7). De berører ikke det som er endret, og feilet bare med mange tester i parallell, slik axe-testen i del 2b av Epic 2.
- `tsc --noEmit`, `npm run lint` og `npm run format:check` er grønne.
- Testene feiler som de skal når koden brytes: R8-testen gir 22 kg uten rettelsen, testen for midnatt gir ingen dato uten kallet i `getCurrentWeek`, testen av nytt program feiler med `loads: []`, og testen av `previousRun` feiler uten filteret på løpetype.

## Del 2: logging på tjeneren

**Resultat:** 1 til beslutning, 3 å rette, 1 utsatt, 28 avvist (36 funn fra fire lag, slått sammen der samme feil ga flere funn). Etter gjennomgangen med Emilie er beslutningen tatt (lista beholdes), 2 funn rettet og 1 avvist (se «Rettet» under del 2). Diffen er `fdc561e..7260ce8` for `src/features/logging` uten `components/`, `src/shared/db` uten `migrations/meta/` og `src/seed`: 19 filer, 1 641 linjer lagt til og 4 fjernet. Hvert funn er etterprøvd mot koden på `chore/code-review-epic-3-del-2`, som er `main` (`f0120dd`).

### Til beslutning

- [x] [Review][Decision] **low: Noen av sitatene er ikke egne linjer, og ett passer ikke med appen.** [`src/features/logging/quotes.ts:16`, `:17`, `:21`, `:29`]
  - Spec 3.6 sier «a fixed list of 24 short, original English lines».
    - «Done is better than perfect.» er et kjent uttrykk.
    - «Another brick in a strong wall.» spiller på en Pink Floyd-tittel.
    - «Steady wins the long run.» ligner ordtaket om skilpadden og haren.
  - «Keep the streak in your heart.» snakker om streaks, som spec 3.7 utsetter til trinn 2.
  - Fra Blind Hunter og Acceptance Auditor.
  - Valg: (a) bytte de fire linjene med egne linjer, (b) beholde lista slik teamet valgte den, eller (c) utsette.
  - **Beslutning (Emilie):** (b). Lista beholdes slik teamet valgte den. Funnet er avvist.

### Å rette

- [x] [Review][Patch] **medium: Pop-upen «Bra jobba» åpnes for økter som ikke er fullført, og for økter fullført ved midnatt.** [`src/features/logging/summary.ts:35`, `src/features/logging/finish.ts:69`]
  - `getFinishedSummary` avviser bare når `context.open` er sann. `open` er usann for alle økter som ikke er i dag, fullført eller ikke.
  - Følgen: `/okt/<en tidligere eller senere økt>/ferdig` viser pop-upen, for eksempel med «0 sett · Ikke fullført». Spec 3.6 sier at bare brukerens egen fullførte økt kommer hit, og at en økt som ble fullført ved midnatt aldri gjør det (FR7).
  - Fra Edge Case Hunter og Acceptance Auditor.
- [x] [Review][Patch] **medium: Ingen test viser at «Fullfør» sender til `?mal=1` når løpemålet nås.** [`src/features/logging/actions.ts:75`]
  - Testene sjekker at `finishSession` gir `goalReached: true`, men ingen kaller `finishSessionAction` og ser adressen. Uten `?mal=1` vises aldri «Du klarte X km!», og alle testene består likevel.
  - Fra Verification Gap.
- [x] [Review][Patch] **low: Notatet sjekkes mot 500 tegn før mellomrommene fjernes.** [`src/features/logging/finish.ts:37`]
  - Et notat på 500 tegn med mellomrom foran eller bak avvises, selv om det som lagres er kortere.
  - Fra Blind Hunter.
  - **Avvist ved gjennomgangen (Emilie):** notatfeltet har `maxLength={500}` ([`finish-form.tsx:103`](../../src/features/logging/components/finish-form.tsx)), så nettleseren lar aldri brukeren skrive mer enn 500 tegn. Tjeneren kan bare avvise et notat som er sendt utenom skjemaet. KI-en foreslo først å rette det, men fant feltgrensen da punktet ble gått gjennom.

### Utsatt

- [x] [Review][Defer] **Feilgrenene i loggehandlingene kjøres ikke av noen test.** [`src/features/logging/actions.ts:17-55`] — utsatt: Svarene for innlogget-mangler (`unauthorized`) og lagringsfeil i `logSetAction`, `removeSetAction`, `saveRunAction` og `finishSessionAction` er tynne omslag rundt funksjoner som er godt testet. Passer i del 4 (testene).

### Avvist

**Blind Hunter**

- `false` Diffen har ingen tester: testene ligger i `tests/integration/logging.test.ts`, `tests/engine/logging.test.ts` og `tests/engine/motivation.test.ts` (del 4).
- `low` `set_log` mangler `CHECK (set_number >= 1)`, og `removeSet` bruker negative nummer et øyeblikk: virker i dag. En slik sjekk er ikke planlagt.
- `low` Databasen har ikke de samme grensene som valideringen: alle skrivinger går gjennom `validateSet` og `validateRun`, også seeden.
- `low` `status` og `effort` er vanlige tekstkolonner med casting: verdiene er sikret av CHECK i databasen.
- `low` Hvert sett laster hele økta på nytt: ytelse, ikke merkbart med dagens datamengde.
- `low` `loggedBefore` gjentar `previousSets`: ren opprydding.
- `low` Historikken leser alle logger uten paging: ytelse, ikke merkbart for en bruker i en studentapp.
- `low` Videresendingen bruker `slotId` fra rå input: `finishSession` har alt validert den som UUID.
- `false` En ugyldig `slotId` i adressen gir feil fra Postgres: `getSession` sjekker UUID først (`src/features/plan/week.ts:348`), og alle leserne kaller den.
- `low` Logikk og meldinger er gjentatt i flere filer: ren opprydding.
- `low` Oppsummeringen gjør de samme spørringene to ganger: ytelse.
- `false` `getActiveSlotId` velger tilfeldig mellom to påbegynte økter samme dag: en uke har høyst én økt per dag (dagsmønstrene og `move_session` avviser en dag som er tatt, `changes.ts:221`).
- `low` `api.ts` har `server-only` og eksporterer klientkomponenter: virker, og bygget feiler om en klientkomponent importerer den.

**Edge Case Hunter**

- `low` Feiler `recordFinishedSession` etter at økta er lagret, registreres aldri målet: `recordGoalFromLogs` (del 1) registrerer det når Uke leses.
- `low` Feiler lesingen etter at et sett er lagret, ser brukeren en feil: settet er lagret, og et nytt forsøk gir samme sett (unik nøkkel).
- `false` En løpetur uten distanse i planen stopper demo-seeden: alle løpeturer i planen har distanse.
- `false` En planlagt vekt utenfor 0,5-steget stopper demo-seeden: seeden bruker 20 kg, og progresjonen runder til 0,5 kg.
- `false` Uke lenker til en tilfeldig av to påbegynte økter samme dag: høyst én økt per dag. Samme funn som hos Blind Hunter.
- `false` «Forrige» kan komme fra en annen påbegynt økt samme dag: høyst én økt per dag.
- `low` Fjernes siste sett, står en tom påbegynt logg igjen: økta er fortsatt påbegynt, og Uke viser den som det.
- `false` `pickQuote` med negativ `random`: bare testene sender inn `random`.
- `false` Et loggført sett mangler i Øktdetalj hvis øvelsen er fjernet fra planen: en loggført økt endres aldri (AD-8).
- `low` Påstanden «målet registreres én gang» holder ikke hvis kallet feiler: som det første funnet over.

**Acceptance Auditor**

- `low` Feiringen av løpemålet vises igjen ved ny lasting eller `?mal=1` skrevet for hånd: avvist også i del 1 og i triagen av Story 3.6.
- `low` «Fullfør» rett etter midnatt på en økt fullført ved midnatt gir «Du kan bare fullføre dagens økt.» og ikke et stille «ok»: sjelden, og meldingen er riktig.
- `false` Å endre et sett i en ferdig øvelse sender skjermen videre: klienten går bare videre når den ikke endret et sett (`exercise-logger.tsx:118`).
- `low` «Forrige» er ikke begrenset til økter før denne: gjelder bare når en eldre økt åpnes, ikke dagens logging.
- `low` Historikken bruker manglende anstrengelse som tegn på midnatt: anstrengelse er påkrevd ved «Fullfør», så det er entydig.

### Rettet

| Funn | Rettelse |
| --- | --- |
| Pop-upen for økter som ikke er fullført | `getFinishContext` har et nytt felt, `finished`, som bare er sant når loggen er lagret som fullført med «Fullfør». `getFinishedSummary` krever det, så siden sender brukeren tilbake for en annen dags økt og for en økt fullført ved midnatt. Siden for anstrengelse (`/fullfor`) bruker fortsatt `open`. Ny integrasjonstest i `tests/integration/logging.test.ts` |
| `?mal=1` uten test | Ny test i `tests/integration/signed-in-actions.test.ts`: en 5 km-løper fullfører 4,0 km (`/ferdig`), så 5,0 km (`/ferdig?mal=1`), og et nytt trykk gir `/ferdig` uten feiring. Klokka låses med `vi.setSystemTime`, fordi handlingen leser den selv |
| Notatgrensen | Avvist, se over |

**Kontroll:**

- Vitest: 586 bestått, 1 hoppet over, mot Postgres fra `docker compose`.
- Playwright `strength-log` og `run-log` (fullfører økter og åpner pop-upen): 12 av 12.
- `tsc --noEmit`, `npm run lint` og `npm run format:check` er grønne.
- Begge de nye testene feiler som de skal når koden brytes: med den gamle sjekken på `open` gir oppsummeringen en pop-up for torsdagens økt, og uten `?mal=1` får målturen bare `/ferdig`.

## Del 3: UI

**Resultat:** 1 til beslutning, 10 å rette, 3 utsatt, 16 avvist (42 funn fra fire lag, slått sammen der samme feil ga flere funn). Beslutningen ble et ellevte punkt å rette. Etter gjennomgangen ett og ett med Emilie er 9 rettet og 2 avvist (se «Rettet» under del 3). Diffen er `fdc561e..7260ce8` for komponentene i `src/features/logging/components`, sidene i `src/app` (økt, historikk og Uke), `src/shared/ui/stepper.tsx`, `globals.css` og `README.md`, pluss tre restfiler som ingen del dekket (`src/features/account/api.ts`, `name.ts` og `src/proxy.ts`): 23 filer, 1 366 linjer lagt til og 8 fjernet. Hvert funn er etterprøvd mot koden på `chore/code-review-epic-3-del-3`, som er `main` (`095e948`).

### Til beslutning

- [x] [Review][Decision] **low: Flere detaljer avviker fra `DESIGN.md` og `EXPERIENCE.md`.** [`src/features/logging/components/session-overview.tsx:43`, `src/shared/ui/dialog.tsx:69`, `src/features/logging/components/exercise-logger.tsx:156`, `src/shared/ui/stepper.tsx`, `src/features/logging/components/finish-form.tsx:106`]
  - Øvelsesraden i Øktoversikt viser «✓ Ferdig» i dempet farge, ikke `{colors.success}`, og har ingen chevron.
  - Pop-upens overskrift bruker `text-title`, ikke `{typography.display}`, og øvelsesnavnet på kortet bruker `text-display`, ikke `{typography.title}`.
  - Feilmeldingen under en stepper har ikke feilikon foran.
  - Å holde inne − eller + gir ikke raskere endring (EXPERIENCE, stepper).
  - Notatfeltet har 2 px kant og `p-3`, ikke 1 px kant og `{spacing.4}`.
  - Fra Acceptance Auditor. Teksten bærer meningen overalt, så ingen av dem er et tilgjengelighetsbrudd.
  - Valg: (a) rette de som bare er klasser (farge og chevron, ikon, notatfeltet) og la overskriftene og «hold inne» stå, (b) la alt stå og notere det som kjente avvik fra designet, eller (c) utsette.
  - **Beslutning (Emilie):** (a). Farge og chevron på øvelsesraden, feilikon under stepperen og notatfeltet rettes. Overskriftene og «hold inne» står som kjente avvik fra designet.

### Å rette

- [x] [Review][Patch] **medium: «Sett N logget. Neste!» leses aldri opp etter siste sett i økta.** [`src/features/logging/components/exercise-logger.tsx:120`, `src/features/logging/components/session-overview.tsx`]
  - Når det ikke er flere øvelser igjen, går kortet til Øktoversikt uten `?logget=N`, og Øktoversikt har ingen `role="status"`. Spec 3.1 krever at meldingen leses opp.
  - Fra Blind Hunter og Acceptance Auditor.
  - **Avvist ved gjennomgangen (Emilie):** påvirker ikke brukeropplevelsen. Øktoversikt viser «✓ Ferdig» på alle øvelsene, så det er tydelig at settet er lagret.
- [x] [Review][Patch] **low: «Avbryt endring» setter ikke stepperne tilbake.** [`src/features/logging/components/exercise-logger.tsx:237`, `:147`]
  - `edit()` legger det valgte settets verdier i stepperne. «Avbryt endring», og å fjerne et sett mens et annet endres, nullstiller bare `editing`, så neste nye sett starter fra verdiene til settet som ble endret.
  - Fra Blind Hunter og Edge Case Hunter.
  - **Avvist ved gjennomgangen (Emilie):** ikke nødvendig å endre. Verdiene står synlig i stepperne og kan justeres før neste sett logges.
- [x] [Review][Patch] **low: En feil når et sett fjernes, vises ikke når alle sett er logget.** [`src/features/logging/components/exercise-logger.tsx:230`]
  - Feilmeldingen ligger inne i blokken som bare vises når det er et sett igjen å logge. Etter siste sett blir en feil ved «Fjern» stille.
  - Fra Edge Case Hunter.
- [x] [Review][Patch] **low: «Tilbake» fra Uke åpner pop-upen og konfettien igjen.** [`src/features/logging/components/finished-popup.tsx:26`]
  - «Ferdig» bruker `router.push("/uke")`, så pop-upen ligger i historikken. `router.replace` passer bedre.
  - Fra Blind Hunter.
- [x] [Review][Patch] **low: Feilmeldingen for manglende anstrengelse i `finish()` kan aldri vises.** [`src/features/logging/components/finish-form.tsx:45`]
  - «Fullfør» er `pending` (aria-disabled) til en anstrengelse er valgt, så `finish()` kjører aldri uten. Grenen er død kode. Teksten vises allerede som hint.
  - Fra Blind Hunter og Edge Case Hunter.
- [x] [Review][Patch] **low: En kommentar sier at «Fullfør» går til Uke.** [`src/features/logging/components/finish-form.tsx:56`]
  - Handlingen går til pop-upen `/okt/[slotId]/ferdig` (Story 3.6).
  - Fra Blind Hunter og Acceptance Auditor.
- [x] [Review][Patch] **low: README beskriver Epic 3 feil på tre steder.** [`README.md:11`, `:48`, `:90`]
  - Statuslinja lister «… progresjon fra loggene og forrige og anbefalt vekt og pace pop-up etter økta med konfetti og treningshistorikk og chat …» uten komma.
  - Avsnittet om **Historikk** inneholder setningene om anstrengelse, låsing, status, midnatt og løpemålet, som hører til **Fullfør økt**.
  - Demo-avsnittet sier at Uke viser «Forrige / Anbefalt» på øvelsene. Det vises på øvelseskortet.
  - Fra Blind Hunter, Edge Case Hunter og Acceptance Auditor.
- [x] [Review][Patch] **medium: Ingen test viser hvilken vekt feltet starter på.** [`src/app/(okt)/okt/[slotId]/[exerciseId]/page.tsx:29-37`]
  - Rekkefølgen anbefalt → forrige gang → tomt, og at et logget sett vinner, regnes ut i siden. Demo-seeden har lik anbefalt og forrige vekt, og E2E leser aldri startverdien. Å bytte rekkefølgen ville bestått alle testene.
  - Fra Verification Gap.
- [x] [Review][Patch] **medium: Ingen test viser «Du klarte X km!» i pop-upen.** [`src/app/(okt)/okt/[slotId]/ferdig/page.tsx:42-48`]
  - Teksten bygges av `mal`, `isRunningGoalReached` og profilen, med komma i 21,1. Testene stopper ved adressen.
  - Fra Verification Gap.
- [x] [Review][Patch] **low: `historyDate` har ingen test.** [`src/features/logging/components/history-view.tsx:49`]
  - Ukedagen regnes som `(getUTCDay() + 6) % 7`. Å fjerne `+ 6` eller bruke `MONTHS[month]` ville bestått alle testene.
  - Fra Verification Gap.

### Utsatt

- [x] [Review][Defer] **«Bra jobba, [navn]!» er aldri testet med et navn.** [`src/features/account/name.ts`] — utsatt: kosmetisk, og funksjonen er tre linjer. Demobrukere har tomt navn. Passer i del 4.
- [x] [Review][Defer] **E2E-testene av pop-upen og konfettien hoppes over på enkelte ukedager.** [`tests/e2e/strength-log.spec.ts:39`, `tests/e2e/run-log.spec.ts:56`] — utsatt: et bevisst valg, og det må til en måte å sette klokka i demo-seeden. Hører til del 4.
- [x] [Review][Defer] **Meldingen som følger med til neste kort, leses kanskje ikke opp.** [`src/features/logging/components/exercise-logger.tsx:61`] — utsatt, ikke etterprøvd (medium hvis det stemmer): `role="status"` er fylt allerede når kortet vises, og mange skjermlesere leser bare endringer. Må sjekkes med en skjermleser.

### Avvist

**Blind Hunter**

- `false` README sier fortsatt at logging kommer i Epic 3: rettet i Epic 2 del 2c.
- `low` `(okt)` mangler `loading.tsx`, `not-found.tsx` og `error.tsx`: standardsidene virker.
- `low` Historikken har egne navn på økter og dager, og datoen mangler år: ingen avvik i dag, og appen har ikke et års historikk.
- `false` Konfettien kan havne utenfor dialogen: `<dialog>` lager egen stablingskontekst, og Acceptance Auditor bekreftet plasseringen.
- `false` Diffen har ingen tester: testene ligger i del 4. Hullene Verification Gap fant, er tatt med under «Å rette».

**Edge Case Hunter**

- `low` Pop-upen kan åpnes for en økt fullført for lenge siden: krever at adressen skrives inn.
- `low` Feiringen av løpemålet vises igjen med `?mal=1`: avvist også i del 1 og 2.
- `low` Et ekstra trykk rett etter lagring på øvelseskortet kan sende settet på nytt: samme sett lagres én gang (unik nøkkel).
- `low` Samme for «Fullfør økt» i Løpelogg: én løpetur per økt (unik nøkkel).
- `low` `?logget=0` leser opp «Sett 0 logget»: krever at adressen skrives inn.
- `low` + eller − på ugyldig tekst i en stepper gir 0 ± steget: verdien vises og kan rettes.
- `low` «Ferdig» kan kalle `router.push` to ganger: ikke vist, og begge går til Uke.
- `false` README sier at treningsflytene kommer senere: rettet i Epic 2 del 2c.

**Acceptance Auditor**

- `low` Feiringen av løpemålet vises igjen: som over.
- `false` Vektfeltet kan være fylt for en øvelse som aldri er logget: planen får bare vekt fra logger, så en øvelse med vekt har alltid «Forrige».

**Verification Gap**

- `false` Testen av øvelseskortet bruker propen `guide`, som ikke finnes i diffen: den kom med Story 2.7b. Ikke en feil.

### Rettet

| Funn | Rettelse |
| --- | --- |
| Opplesning etter siste sett | Avvist av Emilie, se over |
| «Avbryt endring» | Avvist av Emilie, se over |
| Feil ved «Fjern» etter siste sett | Feilmeldingen i `exercise-logger.tsx` ligger nå utenfor stepper-blokken og vises så lenge økta er aktiv |
| «Tilbake» åpner pop-upen igjen | «Ferdig» bruker `router.replace("/uke")` |
| Død gren i `finish()` | Erstattet med en vakt uten feilmelding; hintet forklarer hvorfor «Fullfør» ikke virker ennå |
| Utdatert kommentar | Sier nå at handlingen åpner pop-upen (Story 3.6) |
| README | Komma i statuslinja, setningene om anstrengelse, låsing og status flyttet fra **Historikk** til **Fullfør økt**, og demo-avsnittet sier at øvelseskortet viser «Forrige / Anbefalt» |
| Startvekten | Ny ren funksjon `startingValues` i `src/features/logging/progress.ts`, brukt av øvelsessiden. Fire nye tester i `tests/engine/logging.test.ts` |
| «Du klarte X km!» | Ny ren funksjon `goalText` i `src/features/logging/popup.ts`, brukt av `/ferdig`. To nye tester (5 km og 21,1 km; ikke nådd, styrke og uten profil) |
| `historyDate` | Ny `tests/ui/history-view.test.ts` med tirsdag, søndag og et månedsskifte |
| Designdetaljer (beslutning) | «✓ Ferdig» i `text-success` og en chevron `›` på øvelsesraden, `ErrorIcon` foran feilmeldingen i stepperen (som i `input-field.tsx`), og notatfeltet med 1 px kant og `p-4` |

**Kontroll:**

- Vitest: 595 bestått, 1 hoppet over, mot Postgres fra `docker compose`.
- Playwright `strength-log`, `run-log` og `history`, med axe i lys og mørk modus: 18 av 18. Det dekker den nye fargen på «✓ Ferdig» og ikonet i stepperen.
- `tsc --noEmit`, `npm run lint` og `npm run format:check` er grønne.
- De nye testene feiler som de skal når koden brytes: byttet rekkefølge i `startingValues`, punktum i stedet for komma i `goalText` og en ukedag uten `+ 6` i `historyDate` gir 5 feilende tester.

## Del 4: testene

**Resultat:** 0 til beslutning, 10 å rette, 0 nye utsatt, 27 avvist (43 funn fra fire lag, slått sammen der samme feil ga flere funn). To av de ti er punkter som ble utsatt hit fra del 2 og 3. Diffen er `fdc561e..7260ce8` for `tests/integration` og `tests/e2e`: 9 filer, 1 523 linjer lagt til og 50 fjernet. Del 1–3 har lagt til tester siden, så hvert funn er etterprøvd mot testene på `chore/code-review-epic-3-del-4`, som er `main` (`5413821`).

### Å rette

- [x] [Review][Patch] **medium: E2E viser ikke at dagens økt telles og merkes på Uke etter «Fullfør».** [`tests/e2e/strength-log.spec.ts:112-113`, `tests/e2e/run-log.spec.ts:104`]
  - Demo-seeden har fullført øktene tidligere i uka (Story 3.5 del 2). `getByText("Fullført").first()` og telleren `/^[1-9]\d* av \d+ økter$/` består derfor selv om dagens økt aldri blir telt. Story 3.3 AC4 sier at raden viser «✓ Fullført» og at telleren teller den.
  - Fra Blind Hunter og Acceptance Auditor.
- [x] [Review][Patch] **medium: Løpelogg, pop-upen og konfettien tegnes bare i E2E, og de testene hoppes over på enkelte ukedager.** [`src/features/logging/components/run-logger.tsx`, `finished-popup.tsx`, `confetti.tsx`]
  - `strength-log.spec.ts` hoppes over onsdag og søndag, `run-log.spec.ts` tirsdag og torsdag. Ingen annen test tegner disse komponentene, så en feil i stepperne, oppsummeringen eller `motion-reduce:hidden` på konfettien kan gå gjennom CI på feil dag.
  - Fra Blind Hunter og Verification Gap. Løser også det utsatte punktet fra del 3 om ukedagene.
- [x] [Review][Patch] **medium: Ingen test viser distansen på en løpetur gjennom `getSession`.** [`src/features/plan/week.ts:346`]
  - `uke.spec.ts` sjekker nå bare formatet «x,y km», og integrasjonstestene leser løpeturer bare fra ukelista.
  - Fra Verification Gap.
- [x] [Review][Patch] **medium: Axe og sideveis-sjekken i Historikk kan kjøre på lasteskjelettet.** [`tests/e2e/history.spec.ts:23`]
  - `openHistory` venter bare på overskriften «Historikk», som også står i `loading.tsx`. Da kan axe og 320 px-sjekken gå før radene finnes.
  - Fra Edge Case Hunter.
- [x] [Review][Patch] **medium: Ingen test viser at demo-brukeren slettes når historikken feiler under seeding.** [`src/seed/demo.ts:21-24`]
  - Spec 3.5b: «if any step fails, the demo user is deleted». Testene for feil stopper før `seedDemoHistory`.
  - Fra Acceptance Auditor.
- [x] [Review][Patch] **medium: Feilgrenene i loggehandlingene har ingen test.** [`src/features/logging/actions.ts`]
  - Utsatt hit fra del 2: `unauthorized` og lagringsfeil i `logSetAction`, `removeSetAction`, `saveRunAction` og `finishSessionAction`.
- [x] [Review][Patch] **low: «Bra jobba, [navn]!» er aldri testet med et navn.** [`src/features/account/name.ts`]
  - Utsatt hit fra del 3.
- [x] [Review][Patch] **low: Kommentarene i `uke.spec.ts` sier «etter i dag», men filteret tar med tidligere økter.** [`tests/e2e/uke.spec.ts:127-129`, `:145-147`]
  - Filteret er `s.date !== today`, så testen kan åpne en økt som seeden har fullført. Testen virker, men kommentaren og meldingen ved hopp sier noe annet.
  - Fra Verification Gap, Edge Case Hunter og Acceptance Auditor.
- [x] [Review][Patch] **low: To testnavn lover mer enn testene sjekker.** [`tests/integration/logging.test.ts:563`, `tests/e2e/history.spec.ts`]
  - «returns the planned load as the recommended load» sjekker bare at første uke ikke har vekt. «a run in the history shows distance, time and pace» sjekker ikke tiden.
  - Fra Blind Hunter.
- [x] [Review][Patch] **low: Grenseverdiene er ikke testet.** [`tests/engine/logging.test.ts`]
  - 500 kg er øvre grense for vekt, men bare 101 reps og 150 km / 700:00 er testet. Nøyaktig 100 reps, 500 kg, 100 km og 600:00 skal godtas.
  - Fra Blind Hunter.

### Avvist

**Blind Hunter**

- `false` `run-log.spec.ts` regner ut dagens løpstype fra en uke som starter i dag: motoren gir øktene type ut fra hele dagsmønsteret og filtrerer bort dagene før start etterpå (`generateFirstWeek`), så dagens type er den samme.
- `low` Koblingen fra ukedag til profil i `strength-log.spec.ts` bruker casting: virker, og demo-profilene er faste.
- `low` Øktdetalj mangler test for 320 px, og axe dekker ikke tom historikk eller en løpetur: listen er testet, og tom historikk er en enkel tekst.
- `low` Ingen E2E for feil økt-id i Historikk: integrasjonstestene dekker andres økt, en uferdig økt og en id som ikke er en UUID.
- `false` Progresjonen er bare testet på den glade stien: `tests/engine/progression.test.ts` har én test per rad i progresjonstabellen (del 1).
- `false` Det er uavklart om en delvis fullført løpetur gir løpemålet: en lagret løpetur regnes som fullført (teamets beslutning 2026-11-28).
- `low` `demo.test.ts` dekker bare profil A og C: B og D bruker samme kode.
- `low` Slettetesten legger en løpelogg på en styrkeøkt: virker, og tabellen har ingen slik regel.
- `low` Hjelpefunksjoner er kopiert mellom E2E-filene: ren opprydding.
- `low` Småting i kommentarer og `afterAll`: ren opprydding.

**Edge Case Hunter**

- `low` E2E kan feile rundt midnatt i Oslo (tre funn): testene kjøres ikke da.
- `false` Løkka i `strength-log.spec.ts` kan stoppe stille etter 60 runder: `toHaveURL` rett etter løkka feiler med en tydelig melding.

**Acceptance Auditor**

- `false` «Anbefalt» og startvekten er ikke testet: `startingValues` og `tests/ui/exercise-logger.test.ts` dekker dem (del 2.7b og del 3).
- `false` `run-log.spec.ts` følger ikke den nye demoen: som over.
- `low` Demoen på en mandag og profil B og D er ikke testet: samme kode som A og C.
- `low` «Sist: m:ss min/km» for demo C er bare testet som data: linja er testet i `tests/ui/week-view.test.ts` (del 1).
- `low` Fokusfellen og Escape i pop-upen er ikke testet: `Dialog` er felles og ble testet i Epic 4.
- `false` Feiringen av løpemålet er ikke testet: `goalText` og videresendingen med `?mal=1` er testet (del 2 og 3).
- `low` «Fullfør» på en økt fullført ved midnatt er ikke testet som stille «ok»: avvist i del 2.
- `low` Bare én ankertekst sjekkes i E2E: alle står i samme komponent.
- `low` Omnummerering og «åpne hvilken som helst øvelse» er bare testet i integrasjon: dekket der.
- `false` Valideringsmeldingene er ikke testet: `tests/engine/logging.test.ts` dekker negativ vekt, reps som ikke er heltall, steget på 0,5 kg og 101 reps.
- `low` Avvisningen av et hull i settnummer er strengere enn spec 3.1: et bevisst valg i implementeringen.
- `low` Løpeprogresjonen er ikke lest fra den lagrede planversjonen: ukelista leser den samme versjonen.
- `low` Rekkefølgen og anstrengelsen i Historikk er bare testet i integrasjon: dekket der.

### Rettet

Alle ti rettet etter Emilies valg («Du kan rette alle feilene»).

| Funn | Rettelse |
| --- | --- |
| Dagens økt på Uke | `strength-log.spec.ts` og `run-log.spec.ts` leser telleren før økta åpnes og sjekker at den har gått opp med én etter «Fullfør», og at raden for i dag (den eneste som lenker til `/okt/`) viser «Fullført» |
| Løpelogg, pop-upen og konfettien | Nye `tests/ui/run-logger.test.ts` (tomme steppere, knappetekster og steg, lagrede verdier, notatet og utfordringen for rask kort tur, låst etter fullføring) og `tests/ui/finished-popup.test.ts` (navngitt dialog, oppsummering, melding, sitat med `lang="en"`, neste økt, målteksten, konfettien skjult for skjermlesere og med `motion-reduce:hidden`, og det stillestående merket). De kjører hver dag |
| Distansen gjennom `getSession` | `plan.test.ts` sjekker at langturen på 3,5 km også kommer fra `getSession` |
| Historikk og lasteskjelettet | `openHistory` venter til `role="status"` «Laster historikken» er borte før axe og 320 px-sjekken |
| Feil under seeding | Ny test i `demo.test.ts`: `finishSession` feiler midt i historikken, etter at sett er logget, og ingen ny demobruker blir igjen |
| Feilgrenene i loggehandlingene | Ny test i `signed-in-actions.test.ts`: alle fire handlingene gir `unauthorized` uten innlogging, og lagringsmeldingen når databasen er nede |
| Hilsenen med navn | Ny test i `auth.test.ts`: navnet trimmes, og tomt navn, bare mellomrom og ukjent bruker gir `null` |
| Kommentarene i `uke.spec.ts` | Sier nå «en annen dag enn i dag», tidligere eller senere |
| Testnavn | «has no recommended load in a first week …», og testen av løpeturen i Historikk sjekker også distansen og tiden |
| Grenseverdier | 500 kg og 100 reps godtas og 500,5 kg avvises; 100 km og 600:00 godtas og 100,1 km og 600:05 avvises |

**Kontroll:**

- Vitest: 607 bestått, 1 hoppet over, mot Postgres fra `docker compose`.
- Playwright `strength-log`, `run-log`, `history` og `uke`: 30 av 30, ingen hoppet over (fredag 4. desember).
- `tsc --noEmit`, `npm run lint` og `npm run format:check` er grønne.
- De nye testene feiler som de skal når koden brytes: uten `deleteDemoUser` i `startDemo`, uten `try/catch` i `saveRunAction`, uten `trim()` i `getDisplayName`, uten `motion-reduce:hidden` på konfettien og med feil steg i Løpelogg gir 6 feilende tester.
- Under kontrollen var Docker stoppet etter et avbrudd i økten. Den ble startet igjen, og migreringene kjørt.

## Oppsummering av Epic 3

Alle fire delene er gjennomgått med fire uavhengige lag og etterprøvd mot koden på `main`.

- **Beslutninger:** 3, alle tatt av Emilie (løpetur fullført ved midnatt gir løpemålet, sitatlisten beholdes, designavvik som bare er klasser rettes).
- **Rettet:** 31 punkter (10 i del 1, 2 i del 2, 9 i del 3 og 10 i del 4).
- **Avvist av Emilie ved gjennomgangen ett og ett:** 3 (notatgrensen i del 2, opplesningen etter siste sett og «Avbryt endring» i del 3).
- **Utsatt og løst i del 4:** feilgrenene i loggehandlingene (fra del 2) og hilsenen med navn (fra del 3). E2E-testene hoppes fortsatt over på enkelte ukedager, men skjermene de dekker er nå testet hver dag i `tests/ui/`.
- **Står igjen i `deferred-work.md`:** en sjekk med skjermleser av om «Sett N logget. Neste!» leses opp på neste kort.
