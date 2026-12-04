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
