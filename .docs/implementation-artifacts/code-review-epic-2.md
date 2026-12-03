# Kodegjennomgang: Epic 2 (Plan og profil)

**Dato:** 2026-12-03 · **Utført av:** Knut Aardal med Claude Code (`bmad-code-review`) · **Modus:** full, mot `epic-2-context.md`, spec 2.2–2.7 og story 2.1 i `epics.md`

## Hva ble gjennomgått

- **Diff:** `0ebe801..fdc561e` (PR #39–#42 og #44–#46: story 2.1 med Zod-skjema og dekningstest, og story 2.2–2.7). `fdc561e` er siste commit i story 2.7. Story 2.7 og 3.1–3.4 ble flettet som stablede PR-er, så Epic 3 er holdt utenfor.
- **Delt i to:** hele diffen er om lag 7 900 linjer, så gjennomgangen er delt i to deler.
  - **Del 1:** motoren, øvelsesbiblioteket og motortestene (`src/shared/engine`, `data/`, `tests/engine`), med hele `data/exercises/exercises.json`. Det er 10 filer og om lag 2 900 linjer.
  - **Del 2:** funksjoner, UI og database (`src/features`, `src/app`, `src/shared/ui`, `src/shared/db`, `tests/integration`, `tests/e2e`).
- **Utelatt:** de genererte migreringssnapshotene i `src/shared/db/migrations/meta/`.
- **Sjekket mot dagens kode:** diffen viser koden slik den var da Epic 2 var ferdig. Motoren er endret siden, av story 3.4 (`7e931f5`), story 4.2 (`15a38bb`) og rettelsen av story 2.6 (`bfacb84`). Hvert funn er etterprøvd mot koden på `main` (`504177f`), så funn som senere er rettet, kommer ikke med.
- **Testene før gjennomgangen:** alle Epic 2-testene er kjørt mot `main`. Vitest (motor og integrasjon): 164 bestått, ingen hoppet over. Playwright (onboarding, rediger profil, Uke): 29 bestått.

## Hvordan

Fire uavhengige gjennomganger kjørte parallelt. Hver hadde sin egen kontekst og så ikke de andres funn.

| Lag | Oppgave |
| --- | --- |
| Blind Hunter | Leste bare diffen, uten spec eller prosjektkontekst, og lette etter feil og mangler |
| Edge Case Hunter | Grensetilfeller og feilstier, og om commit-meldingenes påstander stemmer |
| Verification Gap | Oppførsel som ingen test ville fange hvis den ble ødelagt |
| Acceptance Auditor | Diffen mot akseptkriteriene og «Always»-reglene i spec 2.2–2.7 og story 2.1 |

Hvert funn ble etterprøvd i koden før det fikk en dom: `high`, `medium`, `low` eller `false`. Funn med dommen `false` er avvist med begrunnelse. Det samme gjelder `low`-funn som brukere sjelden vil møte, og som det ville kostet mer kompleksitet å rette.

## Del 1: motor, bibliotek og motortester

**Resultat:** 3 til beslutning, 5 å rette, 0 utsatt, 25 avvist (etter at like funn fra flere lag er slått sammen). Alle tre beslutningene er tatt, og alle 8 funn er rettet på branchen `chore/code-review-epic-2` (se «Rettet» under del 1). Under rettingen kom ett nytt funn, som er utsatt.

### Til beslutning

- [x] [Review][Decision] **medium: Neste uke kopierer økter laget med den gamle profilen etter en endring av erfaring eller hovedfokus midt i uka.** [`src/shared/engine/plan.ts:173-184`]
  - `replanWeek` beholder øktene før i dag uendret. `generateNextWeek` kopierer så forrige ukes økt med samme mal og samme nummer i rekken, og bytter bare til ny profil hvis en øvelse ikke lenger er tillatt der brukeren trener (R5).
  - Eksempel: styrke, 3 økter, nybegynner → erfaren på onsdag. Mandag beholder 4 øvelser × 3 sett. Neste mandag kopierer den gamle mandagen, og slik fortsetter det hver uke. Endringen når aldri den økta, og fullkroppsøktene i samme uke blir ulike.
  - Gjelder også endring av hovedfokus (ekstra sett og ekstra øvelse for erfarne).
  - Fra Blind Hunter, Edge Case Hunter og Acceptance Auditor.
  - **Beslutning (Knut):** nytt innhold. En økt kopieres bare når den har de samme plassene og settene som profilen planlegger nå. Ellers får den startinnholdet, og belastningen kommer fra loggene som før.
- [x] [Review][Decision] **medium: Den faste korte, raske løpeturen følger ikke med når lengste løpetur senkes.** [`src/shared/engine/plan.ts:199-202`, `334-341`]
  - Distansen er lagret på programmet (R7) og brukes uendret av `replanWeek` og `generateNextWeek`. `progressRuns` endrer den heller ikke.
  - Eksempel: profil D senkes til 3 km. Langturen blir 3 km, men den raske turen er fortsatt 7,5 km. Det er over 3 × 1,1 (R7) og lengre enn langturen.
  - Fra Edge Case Hunter og Acceptance Auditor.
  - **Beslutning (Knut):** regn ut på nytt ved enhver endring av lengste løpetur, opp eller ned. KI-forslaget var å bare senke den når lengste løpetur senkes. Knut valgte en enklere regel: den raske turen følger alltid profilen.
- [x] [Review][Decision] **medium: R3 kan brytes over ukeskiftet når antall økter endres fra 4.** [`src/shared/engine/plan.ts:164-167`, `src/shared/engine/validate.ts:64-78`]
  - En uke med 4 styrkeøkter slutter med `lower` på søndag. Endres antallet til 5 (mandag er `lower`) eller 3 (mandag er `full_body`), trenes bein to dager på rad.
  - Beslutningen 2026-11-28 (nytt antall gjelder fra neste mandag) beskytter R2 og R3 inne i uka, men ikke søndag → mandag. `validateWeek` ser bare på én uke.
  - Fra Blind Hunter, Edge Case Hunter og Verification Gap.
  - **Beslutning (Knut):** dropp mandagen. Den første uka med nytt antall får ikke mandagsøkta hvis den trener en kroppsdel som søndagen trente. KI-forslaget var å utsette funnet, fordi regelen hører hjemme i PRD-en.

### Å rette

- [x] [Review][Patch] **medium: Erfarne med 4 økter som starter tirsdag–fredag får aldri bicepsøvelse.** [`src/shared/engine/plan.ts:173-176`]
  - Øvelsen for biceps eller triceps veksler mellom de to overkroppsøktene. En første uke som starter tirsdag–fredag, har bare den andre overkroppsøkta (triceps).
  - Neste uke kopierer «første `upper`» fra den, så begge overkroppsøktene får triceps. Det fortsetter hver uke, siden hver uke kopierer forrige.
  - Rettelse: kopier den tidligere økta med samme mal og de samme bevegelsesmønstrene som den nye økta, ellers startinnholdet. Test med programstart på fredag.
- [x] [Review][Patch] **medium: Rolige korte turer går tilbake til gammel distanse etter en endring av lengste løpetur midt i uka.** [`src/shared/engine/plan.ts:203`]
  - `earlierRuns.find` tar den første turen av typen i forrige uke. Etter en endring på torsdag har mandagens rolige tur den gamle distansen og fredagens den nye. Neste uke kopierer mandagens.
  - Rettelse: kopier den siste turen av typen (`findLast`), og test det.
- [x] [Review][Patch] **medium: Flere av validatorens regler kan fjernes uten at noen test feiler.** [`tests/engine/plan-validate.test.ts`]
  - Testen for R4 godtar hvilken som helst R4-melding, og den brutte uka bryter to regler. Disse sjekkene har ingen egen test:
    - langturen på siste treningsdag (R4)
    - malene for antall økter (R4)
    - løping og styrke blandet (R4)
    - en økt utenfor uka (R9)
    - en tur uten distanse (R7)
  - Rettelse: én test per regel med en uke som bare bryter den regelen, og en presis melding i hver.
  - Fra Verification Gap.
- [x] [Review][Patch] **medium: Validatoren kjøres bare over alle kombinasjoner for den første uka.** [`tests/engine/plan-validate.test.ts:50-67`]
  - Story 2.2 sier at enhver generert plan skal bestå. `generateNextWeek` og `replanWeek` sjekkes bare i to enkelttilfeller.
  - Rettelse: kjør også neste uke og omplanlegging midt i uka gjennom validatoren for alle kombinasjoner.
  - Fra Acceptance Auditor.
- [x] [Review][Patch] **low: Validatoren melder R6 for hver uke med en belastning.** [`src/shared/engine/validate.ts:121-122`]
  - Etter story 3.4 og 2.7 har planlagte øvelser belastning fra loggene. Validatoren vil da feile på gyldige uker. Spec 2.2 sier at validatoren skal sjekke R1–R5, R7 og R9, ikke R6.
  - Rettelse: fjern R6-sjekken fra validatoren og testen for den. R6 er dekket av progresjonstestene.
  - I samme fil: kommentaren «Upper on Mon and lower moved next to...» i `plan-validate.test.ts:87` er en rest etter redigering, og `load: 20 as never` på linje 151 forsvinner med R6-testen.

### Utsatt

- [x] [Review][Defer] **medium: En senket lengste løpetur sent i uka kan gi for lange rolige turer neste uke.** [`src/shared/engine/plan.ts:220-225`] — funnet under rettingen, ikke av en gjennomgang.
  - Senkes lengste løpetur etter ukas siste rolige tur, har uka ingen rolig tur med ny distanse. Neste uke kopierer den gamle, og `progressRuns` senker aldri en distanse, så den kan bli over R7-grensen.
  - Det samme gjelder langturen hvis den alt er logget.
  - Hva som skal skje, er en ny beslutning: kopiere og kappe ved grensen, eller bruke startdistansen. Står i [deferred-work.md](deferred-work.md).

### Avvist

**Rettet etter Epic 2**

- `false` Belastning som `generateRenewedWeek` tar med, blir `null` i uke 2: rettet i story 3.4 (`7e931f5`). `progressExercise` beholder den planlagte belastningen.
- `false` Dagens fullførte økt erstattes ved en profilendring: rettet i `bfacb84`. `replanWeek` tar nå imot `loggedDates` og beholder loggede økter (AD-8).

**Blind Hunter**

- `false` `replanWeek` håndterer ikke bytte av fokus: et nytt fokus eller et nytt løpemål starter et nytt program (`src/features/plan/replan.ts:43-46`), så `replanWeek` får aldri blandet fokus.
- `false` Lengste løpetur under 0,5 km gir turer på 0 km: skjemaet krever minst 1 km (`MIN_LONGEST_RUN_KM` i `src/features/profile/schemas.ts`).
- `low` `inferSessionsPerWeek` faller tilbake til foretrukket antall når ingen mønstre passer: lagrede uker kommer alltid fra motoren, så tilfellet krever korrupte data.
- `low` `generateNextWeek` sjekker ikke at forrige uke er tidligere: bare `plan.api` kaller den, alltid med forrige lagrede uke.
- `low` Bibliotekets invarianter står bare i testene, ikke i Zod-skjemaet: biblioteket er en statisk fil, og testene feiler ved brudd.
- `low` Rekkefølgen i `exercises.json` styrer valget av øvelse: å endre rekkefølgen er ikke en vanlig utvikleroppgave, og profiltestene A–E viser endringen.
- `low` `plan-view.test.ts` ligger under `tests/engine`: plasseringen er kosmetisk.
- `false` R7-grensen kan feile på flyttall: 5,5 > 5,500000000000001 er usant, så en tur på nøyaktig +10 % godtas.
- `false` `changedDays` antar én økt per dag: R9 gir aldri to økter samme dag, og nøklene sorteres likt på begge sider.
- `low` Engelske navn i biblioteket («Pullups», «Dead bug», «Pike push-up»): navnene er vanlige på norske treningssentre.
- `false` Pullups hjemme krever stang: README for biblioteket sier at hjemmeøvelser kan bruke stang, bordkant, stol eller trinn (R5).
- `false` Sporbarhetsfila er ikke oppdatert: den er utenfor del 1. `.docs/sensorveiledning-sporbarhet.md` er oppdatert for hver story.

**Edge Case Hunter**

- `low` En økt uten øvelser kopieres videre: dekningstesten for biblioteket sikrer øvelser for hvert mønster hjemme og på gym.
- `false` Tallkolonner fra databasen som tekst gir falske endringer: E2E-testen «saving the same answers says nothing was changed» består.
- `low` En kroppsvektøvelse får belastning fra `loads`: logger for kroppsvektøvelser har ingen belastning.
- `low` Misvisende feilmelding når programstart er i en senere uke: bare `plan.api` kaller funksjonen.
- `false` R3 mellom styrkeøkt og løpetur: R4 tillater ikke å blande dem.

**Acceptance Auditor**

- `low` Fornyet program gir belastning også til øvelser som ikke er beholdt: belastningen er den siste loggede for samme øvelse og er nyttig. Tilfellet krever at øvelsen ble byttet ut tidligere i det gamle programmet.
- `low` `changeLines` ligger i `src/features/plan/view.ts`, ikke i motoren: avvik i plassering. Linjene og testene finnes.
- `low` R1 teller maler, ikke planlagte øvelser: dekningstesten sikrer at hver mal får øvelser.
- `false` Biblioteket har ikke merket «hjemme»: `gym | both` er et dokumentert valg i README for biblioteket.
- `low` Testen for hjemmeutstyr slipper gjennom øvelser uten utstyr i kilden (flasker, stol): README beskriver dette utstyret, og øvelsene er valgt for hånd.
- `low` Ingen kode gjør en rask tur om til rolig tur ved R3: de faste R9-dagene gjør det unødvendig til Epic 4.

**Verification Gap**

- Ingen avviste funn. Funnet om R3 over ukeskiftet er slått sammen med beslutningen over.

### Rettet

| Funn | Rettelse |
| --- | --- |
| Gammel profil kopieres (beslutning 1) og biceps mangler | `generateNextWeek` kopierer økta med samme mal og samme nummer når den har de samme plassene (mønster eller reservemønster) og settene som profilen planlegger nå. Ellers kopierer den en annen økt med samme mal som passer, eller bruker startinnholdet. Hjelperen `sameSlots` i `src/shared/engine/plan.ts` |
| Rask tur ved ny lengste løpetur (beslutning 2) | `src/features/plan/replan.ts`: `changesLongestRun` gir motoren `null`, så den raske turen regnes ut fra den nye profilen. Den nye distansen lagres på programmet, også når ingen dag denne uka endres |
| R3 over ukeskiftet (beslutning 3) | `generateNextWeek` dropper mandagsøkta når den deler kroppsdel med forrige ukes søndagsøkt. Bare når søndagen er dagen før, ikke etter et opphold på flere uker |
| Rolige turer går tilbake | `earlierRuns.findLast` i stedet for `find` |
| Validatorregler uten test | Én test per regel i `tests/engine/plan-validate.test.ts`, hver med en uke som bare bryter den regelen og en eksakt melding (R3, R4 langtur, R4 maler, R4 blandet, R7 uten distanse, R9 utenfor uka). Den rotete R3-kommentaren er borte |
| Validatoren bare for første uke | Ny `describe` som kjører validatoren på neste uke etter en første uke fra hver ukedag, på neste uke etter hvert bytte av antall økter, og på omplanlagte uker for hvert par av profiler og hver ukedag |
| R6 i validatoren | Sjekken og testen er fjernet. R6 er dekket av progresjonstestene |

**Nye tester:** i `tests/engine/plan.test.ts` (start på fredag gir biceps og triceps, endring av erfaring og av hovedfokus, siste rolige tur, mandagen droppes ved 4 → 3 og 4 → 5, mandagen beholdes ellers) og i `tests/integration/profile-edit.test.ts` (lengste løpetur senket og hevet gir ny rask tur i uka og på programmet).

**Kontroll:**

- Vitest: 551 bestått, 1 hoppet over (som før), mot Postgres fra `docker compose`.
- Playwright `onboarding`, `profile-edit`, `uke` og `demo`: 40 bestått.
- `npm run lint`, `npm run format:check` og `tsc --noEmit` er grønne.
- De nye testene er prøvd mot den gamle koden: de 6 nye motortestene og de 2 nye integrasjonstestene feiler mot koden på `main`, slik de skal.
- Én eksisterende test er endret: «copies each strength template's content by occurrence» endret antall sett for å etterligne en endret øvelse. Nå bytter den øvelsen, slik coachen gjør (Story 4.2). Et annet antall sett betyr nå en annen profil.

## Del 2: funksjoner, UI og database

Ikke gjennomgått ennå.
