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

Del 2 er om lag 4 985 linjer, så den er delt i to:

- **2a:** kildekoden (`src/features`, `src/app`, `src/shared/ui`, `src/shared/db`), 2 975 linjer.
- **2b:** testene (`tests/integration`, `tests/e2e`), 1 754 linjer. Se «Del 2b» nederst.
- **2c:** restfilene i diffen som verken del 1 eller del 2 dekket (`src/proxy.ts`, `src/shared/lib/dates.ts`, `playwright.config.ts` og `README.md`), 38 linjer. Se «Del 2c» nederst.

## Del 2a: funksjoner, UI og database (kildekode)

**Resultat:** 1 til beslutning, 9 å rette, 1 utsatt, 21 avvist (etter at like funn fra flere lag er slått sammen). Hvert funn er etterprøvd mot koden på `chore/code-review-epic-2`, som har `main` (`504177f`) og rettelsene fra del 1. Beslutningen er tatt, og alle 10 funn er rettet på samme branch (se «Rettet» under del 2a).

### Til beslutning

- [x] [Review][Decision] **medium: Planendringen og profilen lagres ikke i én transaksjon.** [`src/features/profile/edit.ts:97-99`]
  - `replanFromToday` committer sin egen transaksjon, og `saveProfile` kjører etterpå, utenfor den. Feiler lagringen av profilen, har planen ny versjon eller nytt program mens profilen er den gamle.
  - Et nytt forsøk fra samme skjema får «stale», fordi versjonen har flyttet seg. Etter en ny lasting retter det seg ved en versjonsendring. Ved bytte av fokus eller løpemål startes derimot enda et nytt program.
  - Spec 2.6 sier at det å beholde programmet gir én ny versjon «in one transaction», og commit-meldingen til `81c294d` sier «saves a confirmed change once».
  - Fra Blind Hunter, Edge Case Hunter og Acceptance Auditor.
  - Valg: (a) lagre profilen i samme transaksjon, ved at `saveProfile` tar imot `tx` og `replanFromToday` kaller den, eller (b) utsette, fordi det krever en databasefeil akkurat mellom de to skrivingene.
  - **Beslutning (Knut):** rette det (a). KI-en anbefalte (a). Knut ba om en forklaring av fordeler og ulemper på norsk før han valgte.

### Å rette

- [x] [Review][Patch] **medium: «Avbryt» og Escape lukker dialogen mens «Bekreft» kjører, men endringen lagres likevel.** [`src/features/profile/components/profile-edit-form.tsx:228-244`]
  - Brukeren tror endringen er avbrutt, og blir så sendt til Uke med den nye planen.
  - Rettelse: `disabled={pending}` på «Avbryt», og `onClose` gjør ingenting mens `pending`.
- [x] [Review][Patch] **medium: Ingen test sjekker at en endring av bare antall økter lagrer profilen.** [`tests/integration/profile-edit.test.ts`]
  - `replanFromToday` gir `unchanged`, og `saveProfileEdit` lagrer da profilen. Ingen test går den veien, så det nye antallet kan slutte å bli lagret uten at noen test feiler.
  - Fra Verification Gap.
- [x] [Review][Patch] **medium: Ingen test sjekker at en løper beholder erfaringen sin.** [`src/features/profile/edit.ts:56-60`]
  - Uten flettingen får en erfaren løper (demoprofil D) bekreftelsesdialogen for uendrede svar, og «Bekreft» setter erfaringen til `beginner`.
  - Rettelse: test at uendrede svar gir `unchanged`, og at erfaringen er `experienced` etter en endring av lengste løpetur.
  - Fra Verification Gap.
- [x] [Review][Patch] **medium: `chooseProgramAction` og feltnavnet i programkortet er ikke testet.** [`src/features/plan/actions.ts`, `src/features/plan/components/program-card.tsx`]
  - Et annet feltnavn enn `answer` ville gjøre begge knappene i uke 9 virkningsløse, og CI ville vært grønn.
  - Rettelse: integrasjonstest av handlingen med `answer=new`, `answer=continue`, en ugyldig verdi og uten innlogging.
  - Fra Verification Gap.
- [x] [Review][Patch] **low: Linjene i dialogen for nytt program er ikke testet.** [`src/features/plan/replan.ts:144-146`]
  - Filteret som tar bort dager før i dag, kan fjernes uten at noen test feiler. Dialogen ville da vise endringer på dager som er historie.
  - Rettelse: sjekk `preview.lines` i testen for bytte av fokus på en onsdag.
  - Fra Verification Gap.
- [x] [Review][Patch] **low: Dagens hviledag har motstridende klasser for ramme og luft.** [`src/features/plan/components/week-view.tsx:52-54`]
  - `border-border p-4` og `border-2 border-primary p-5` står sammen. Hvilken som vinner, avgjøres av rekkefølgen i generert CSS. Raden for en økt bruker riktig valg mellom dem.
  - Fra Blind Hunter og Acceptance Auditor.
- [x] [Review][Patch] **low: Noen spørringer filtrerer ikke på `user_id`, og `getSession` gjør ikke det kommentaren sier.** [`src/features/plan/week.ts:165-168`, `getSession`]
  - Spec 2.3 sier at hver spørring filtrerer på `user_id`. Oppslaget av eksisterende uke i `ensureCurrentWeek` og `versionSession` i `getSession` gjør det ikke. Det kan ikke utnyttes, fordi programmet og plassen alt er brukerens.
  - Kommentaren sier «current plan week», men spørringen gir enhver av brukerens plasser. Rettelse: rett kommentaren.
  - Fra Blind Hunter, Edge Case Hunter og Acceptance Auditor.
- [x] [Review][Patch] **low: `slotOrder` avbryter med `break` og stoler på at `storeSessions` lager resten.** [`src/features/plan/replan.ts:263-289`]
  - Går de gamle plassene tom før en logget økt senere i uka, får den loggede økta en ny plass (brudd på AD-8). I dag kan det ikke skje, fordi uka beholder sitt mønster, men kommentaren beskriver ikke det funksjonen gjør.
  - Rettelse: gi plassen `undefined` i stedet for `break`, og rett kommentaren.
  - Fra Blind Hunter, Edge Case Hunter og Verification Gap.
- [x] [Review][Patch] **low: Fremdriftslinja leses to ganger og har ingen tekstverdi.** [`src/shared/ui/progress-bar.tsx:15-21`]
  - Den synlige teksten og `aria-label` er like. Rettelse: `aria-labelledby` til teksten og `aria-valuetext={label}`.
  - Fra Blind Hunter.

### Utsatt

- [x] [Review][Defer] **low: E2E-sjekken for skjult teller i en tom uke kunne aldri feile.** [`tests/e2e/uke.spec.ts`] — utsatt: regex-en manglet `\`, og grenen finnes ikke lenger i testen på `main`. En tom første uke kan ikke styres fra E2E. Hører til del 2b.

### Avvist

**Blind Hunter**

- `false` Onboarding lagrer profilen før planen: feiler `ensureCurrentWeek`, kaller Uke den igjen og lager planen.
- `false` En løpetur uten distanse gir en tom liste: `storeSessions` lagrer alltid distanse for løpeturer.
- `false` Ikke noe banner resten av uke 9 etter «Fortsett med dette»: spec 2.7 krever det («card replaces the banner for the whole week, also after «Fortsett med dette»»).
- `low` `distanceKm ?? 0`: krever en løpetur uten distanse, som koden aldri lagrer. En CHECK krever ny migrering.
- `low` Ingen CHECK på `focus`, `kind` og `user_id` mot forelderen: all skriving går gjennom `plan`, og skriveveiene er testet.
- `low` Meldinger og typer er kopiert mellom onboarding og redigering: krever en ny delt modul, og E2E-testene sjekker tekstene.
- `low` Redigeringen sjekker ikke manglende svar i nettleseren: tjeneren svarer «Sjekk svarene dine», og de tomme valgene er synlige.
- `low` Profilen viser «12,25 km» og planen «7,0 km»: profilen viser det brukeren skrev.
- `low` 404 for en annens økt får status 200: følger av strømming med `loading.tsx` og krever ny rutestruktur.
- `low` Uke skriver til databasen ved visning, og `getProfile` er uten `cache()`: valgt i AD-13.
- `low` `key={exercise.name}` kan gjentas: de 50 navnene i biblioteket er unike.
- `low` `isRenewalWeek` får `now`, ikke `today`: samme resultat.

**Edge Case Hunter**

- `false` Spørsmålet i uke 9 vises aldri hvis brukeren ikke åpner appen den uka: spec 2.7 sier bare uke 9 (`programWeek === 9`).
- `false` Svaret «new» lagres uten nytt program hvis profilen ikke er styrke: `chooseRenewal` sjekker fokus før transaksjonen (`renewal.ts:71`).

**Acceptance Auditor**

- `low` To samtidige onboarding-poster med ulike svar kan overskrive profilen: krever to faner på siste steg samtidig. Rettelsen krever en ny skrivevei.
- `low` To ulike endringer som begge gir `unchanged`, lagrer begge profilen: avvist alt i spec 2.6-triagen (siste vinner, planen uendret).
- `low` `changeLines` ligger i plan-slicen og bruker hele dagnavn: plasseringen er dokumentert i spec 2.6, og eksemplene i spec-en er eksempler. Rettelsen er å endre spec-en.
- `low` Meldingen ved «stale» har «og prøv igjen» til slutt: rettelsen er å endre spec-en.
- `low` `replanWeek` har flere parametre enn spec-en: følger beslutningen 2026-11-28. Rettelsen er å endre spec-en.
- `low` Klokka leses i server-handlingene: de er inngangspunkter som sidene (AD-13). Rettelsen er å endre spec-en.
- `low` En tom uke viser en setning, ikke «0 av 0 økter»: setningen er tydeligere. Rettelsen er å endre spec-ens notat.

**Verification Gap**

- Ingen avviste funn.

### Rettet

| Funn | Rettelse |
| --- | --- |
| Plan og profil i to transaksjoner (beslutning D1) | `replanFromToday` lagrer profilen sist i sin egen transaksjon, så en feil i lagringen ruller tilbake planendringen. `saveProfile` tar imot en valgfri transaksjon. `saveProfileEdit` lagrer ikke lenger profilen selv |
| «Avbryt» under «Bekreft» | «Avbryt» er deaktivert, og dialogen lukkes ikke med Escape mens endringen lagres |
| Dagens hviledag | Ramme og luft velges med et enten–eller, som for raden med økt |
| `user_id` i spørringene | `ensureCurrentWeek` og `getSession` filtrerer på `user_id` i alle tabellene. Kommentaren til `getSession` sier nå at den gir enhver av brukerens økter |
| `slotOrder` | Gir `undefined` der ingen gammel plass er igjen, så bare den økta får ny plass. Kommentarene til `slotOrder` og `storeSessions` er rettet |
| Fremdriftslinja | `aria-labelledby` peker på den synlige teksten, og `aria-valuetext` er satt |
| Tester for antall økter, løperens erfaring, linjene ved nytt program og knappene i uke 9 | Se «Nye tester» |

**Nye tester:**

- `tests/integration/profile-edit.test.ts`:
  - En feil i lagringen av profilen lagrer verken plan eller profil, både ved ny versjon og ved nytt program. Det samme skjemaet går gjennom én gang når det sendes på nytt.
  - Bare nytt antall økter lagrer profilen uten ny versjon.
  - En erfaren løper beholder erfaringen, og uendrede svar gir «Du har ikke endret noe».
- `tests/integration/plan.test.ts`: linjene for nytt fokus på en onsdag nevner bare dager fra onsdag.
- Ny fil `tests/integration/renewal-action.test.ts`: `chooseProgramAction` med `continue`, `new`, en ugyldig verdi, uten verdi og uten innlogging. Systemklokka settes til uke 9.

**Kontroll:**

- Vitest: 559 bestått, 1 hoppet over (som før), mot Postgres fra `docker compose`.
- Playwright `onboarding`, `profile-edit`, `uke` og `demo`: 40 bestått. Én axe-test i `demo` feilet én gang og besto da den ble kjørt på nytt (11 av 11).
- `npm run lint`, `npm run format:check` og `tsc --noEmit` er grønne.
- Mot den gamle koden feiler de to transaksjonstestene, slik de skal. De andre nye testene dekker oppførsel som allerede var riktig, men som ingen test passet på (funn fra Verification Gap).

## Del 2b: testene

**Resultat:** 1 til beslutning, 8 å rette, 0 utsatt, 32 avvist (etter at like funn fra flere lag er slått sammen). Beslutningen er tatt, og alle 9 funn er rettet på branchen (se «Rettet» under del 2b). Det utsatte funnet fra del 2a er lukket av beslutningen. Diffen er `0ebe801..fdc561e` for `tests/integration` og `tests/e2e`, 12 filer. Hvert funn er etterprøvd mot testene på `chore/code-review-epic-2-del-2b`, som har rettelsene fra del 1 og 2a. Testene er endret mye etter Epic 2 (Story 3.5 la for eksempel inn en hel demouke), så mange funn gjaldt kode som ikke finnes lenger.

### Til beslutning

- [x] [Review][Decision] **medium: Banneret «Ny uke», programkortet i uke 9 og den tomme uka vises ikke i noen test.** [`src/features/plan/components/week-view.tsx:117-121`, `tests/e2e/uke.spec.ts:166-177`]
  - Integrasjonstestene sjekker flaggene `isNewWeek` og `programCard`, og E2E sjekker bare at banneret og kortet *ikke* vises i uke 1. Ingen test ser at banneret har `role="note"` og teksten, eller at kortet har teksten og de to knappene over telleren (2.5 AC2, 2.7 AC1).
  - Den tomme første uka («Ukeplanen din kommer mandag.» og ingen teller) er heller ikke testet. Det er det utsatte funnet fra del 2a: regex-en uten `\` er borte, men ingenting har tatt over sjekken.
  - E2E kan ikke styre klokka til uke 9 eller en tom uke, og banneret vises bare når ingen økt er fullført denne uka (i demoen bare på mandag).
  - Fra Acceptance Auditor, Verification Gap, Blind Hunter og Edge Case Hunter.
  - Valg: (a) en Vitest-test som tegner `WeekView` med `react-dom/server` for en uke med banner, en med kort og en tom uke, (b) en betinget E2E-sjekk av banneret i demoen (dekker ikke kortet eller den tomme uka), eller (c) utsette.
  - **Beslutning (Knut):** (a), en test i Vitest som tegner uka på tjeneren. KI-en anbefalte (a).

### Å rette

- [x] [Review][Patch] **medium: Handlingene i «Rediger profil» og lukking av tipset er ikke testet uten innlogging.** [`src/features/profile/actions.ts`, `src/features/plan/actions.ts:15`]
  - `previewProfileEditAction`, `saveProfileEditAction` og `dismissWelcomeHintAction` henter brukeren fra økta og avviser uten. Testene kaller funksjonene under med en bruker-id, så sjekken kan fjernes uten at noe feiler. Onboarding og programkortet har slike tester.
  - Fra Blind Hunter.
- [x] [Review][Patch] **medium: Ingen test viser at nytt antall økter gir flere økter neste uke.** [`tests/integration/profile-edit.test.ts:125`]
  - Matrisen i spec 2.6: «3 → 4 sessions on Wednesday … next week 4 sessions». Testen sjekker at profilen lagres og at uka er uendret, men går aldri til neste mandag.
  - Fra Acceptance Auditor.
- [x] [Review][Patch] **low: Navnene på to tester lover redusert bevegelse som ingen sjekk ser på.** [`tests/e2e/onboarding.spec.ts:245`, `tests/e2e/uke.spec.ts:226`]
  - «motion is off with reduced motion» og «without motion» slår på `reducedMotion`, men sjekker bare sideveis rulling. Den globale sjekken er i `theme.spec.ts:148`.
  - Fra Verification Gap og Acceptance Auditor.
- [x] [Review][Patch] **low: En rest `page.goto("/profil").catch(() => undefined)` skjuler feil.** [`tests/e2e/onboarding.spec.ts:173`]
  - Fra Blind Hunter og Edge Case Hunter.
- [x] [Review][Patch] **low: Axe skanner ikke løpesteget eller feilen under km-feltet.** [`tests/e2e/onboarding.spec.ts:215-240`]
  - Bare styrkestegene skannes. Løpesteg 2 har det eneste tekstfeltet, og feilen kobles med `aria-describedby`.
  - Fra Blind Hunter og Acceptance Auditor.
- [x] [Review][Patch] **low: Testen av `completeOnboarding` for en bruker med profil sjekker ikke at ingenting endres.** [`tests/integration/onboarding.test.ts:266`]
  - Den sjekker bare svaret `ok`, ikke at profil og rader er som før.
  - Fra Blind Hunter.
- [x] [Review][Patch] **low: Feil ved lagring i «Rediger profil» sjekkes bare på kode, ikke på tekst.** [`tests/integration/profile-edit.test.ts:68-87`]
  - Spec 2.6 AC4: feil kommer tilbake som ren tekst. Testen sjekker `code: "invalid_input"` og `expect.any(String)`.
  - Fra Acceptance Auditor.
- [x] [Review][Patch] **low: Axe-skanningen av en økt står bak `if (count > 0)`.** [`tests/e2e/uke.spec.ts:245`]
  - Demoen har en hel uke siden Story 3.5, så lenken finnes alltid. Forsvinner den, hoppes skanningen stille over.
  - Fra Verification Gap, Blind Hunter og Edge Case Hunter.

### Avvist

**Rettet eller endret etter Epic 2**

- `false` Regex-en `/^0 av d+ økter$/` kunne aldri feile: linja ble fjernet i Story 3.5 (`c1058aa`). Det som manglet, er tatt med i beslutningen over.
- `false` Testene av en økt hoppes over fredag–søndag: demoen har en hel uke siden Story 3.5, så det finnes alltid en økt som ikke er i dag.
- `false` `getByText("2,0 km")` kan treffe flere: testen bruker nå `/^\d+,\d km$/` med `.first()`.
- `false` Demotesten for sletting antar at demoen ikke har plan: den sjekker nå `DEMO_SEEDED`, med plan og logger.
- `false` Ingen sjekk av at hver brukertabell slettes: vakttesten i `account-deletion.test.ts:255` feiler for en tabell som mangler i lista.
- `false` Et ugyldig svar på programkortet er bare testet på skjemaet: `renewal-action.test.ts` (del 2a) tester handlingen med en ugyldig verdi og uten verdi.

**Blind Hunter**

- `false` `registerAction` sender til `/uke`, mens E2E venter `/onboarding`: layouten for appen sender en bruker uten profil videre til `/onboarding` (`src/app/(app)/layout.tsx:16`).
- `low` Telleren etter onboarding godtar 0–4 økter: integrasjonstesten sjekker at 4 lagres, og motortestene sjekker antallet.
- `low` Hjelpere er kopiert mellom E2E-filene: ren opprydding.
- `low` `auth.spec.ts` sjekker ikke innhold i Uke: `uke.spec.ts` gjør det.
- `low` `FOUR_WEEKS_ON` og «a gap of three weeks»: det er tre uker mellom ukestartene, så navnet er kosmetisk.
- `low` Dialogen i «Rediger profil» er ikke testet med tastatur: den delte `Dialog` er testet i `account-deletion.spec.ts:30`.
- `low` «Bekreft» sjekker bare profilen, ikke Uke: planendringen er testet i integrasjonstestene. Spec-oppgaven «Uke shows the new days» er fra før beslutningen om at nytt antall gjelder fra neste uke, så rettelsen er å endre spec-en.
- `low` Løpesteg 2 er ikke testet uten svar i nettleseren: samme komponent som for styrke, og tjeneren er testet.

**Edge Case Hunter**

- `low` `expectedWeek` leser klokka i testen: kan bare gi feil rundt midnatt.
- `low` `PROFILES` er skrevet inn for hånd: en endret demoprofil gir en feilende test, ikke en stille feil.
- `low` `signedIn!` gir TypeError: testen feiler like fullt.
- `low` Første Tab antar at ingenting kan fokuseres før valgene: testen feiler høyt hvis det endres.

**Acceptance Auditor**

- `false` Overføring fra forrige uke kan ikke skilles fra en ny uke: progresjonstestene (`plan.test.ts:764`, `799`) feiler hvis forrige uke ikke brukes.
- `false` «Ja, nytt program» sjekker bare at én øvelse er byttet: motortesten `plan.test.ts:688` sjekker at hver øvelse med alternativ byttes.
- `false` Fokusfellen i dialogen er ikke testet: se over (`account-deletion.spec.ts:30`).
- `false` Ny lengste løpetur sjekker ingen distanse: testen fra del 1 (`profile-edit.test.ts:190`) sjekker den raske turen.
- `low` Gym → hjemme sjekker ikke at øvelsene er hjemmeøvelser: validatoren sjekker R5 for omplanlagte uker (del 1).
- `low` Profilen sjekkes ikke etter «Ja, nytt program»: `chooseRenewal` skriver ikke til profilen.
- `low` Små onboardingregler (✓ på tallvalget, at et valg ikke går videre, siste steg, tastatur ved 200 %, profilen etter ny innlogging): lite å vinne.
- `low` Rammen for i dag og dempede hviledager: CSS, rettet i del 2a.
- `low` Innholdet i «Neste økt» sjekkes ikke: bare dag og navn, og motoren gir øktene.
- `low` Dobbel innsending gir `ok`, ikke «stale»: den andre finner en uendret profil og gjør ingenting (NFR9). Rettelsen er å endre spec-en.
- `low` Meldingen ved «stale» avviker fra spec-en: avvist alt i del 2a.
- `low` Linjene har hele dagnavn, ikke «Tir:»: avvist alt i del 2a.
- `low` Den tomme uka viser en setning, ikke «0 av 0 økter»: avvist alt i del 2a.

**Verification Gap**

- `low` Navnet på integrasjonstesten for registrering sier ikke at layouten sender videre: kosmetisk.

### Rettet

| Funn | Rettelse |
| --- | --- |
| Banner, programkort og tom uke (beslutning D1) | Ny fil `tests/ui/week-view.test.ts` tegner `WeekView` med `react-dom/server`. Den sjekker banneret som merknad over telleren uten knapp, at det forsvinner etter en fullført økt, programkortet med begge svarene (`answer=new` og `answer=continue`) og den tomme første uka uten teller. Handlingene er stubber |
| Handlinger uten innlogging | Ny fil `tests/integration/signed-in-actions.test.ts`: «Lagre endringer» og «Bekreft» gir `unauthorized` og endrer ingenting, «Bekreft» med innlogging lagrer og går til Uke, og tipset lukkes bare med innlogging |
| Antall økter neste uke | Testen for nytt antall økter går til neste mandag og sjekker 4 økter |
| Redusert bevegelse | «motion» er tatt ut av de to testnavnene, og `emulateMedia` er fjernet. En kommentar viser til `theme.spec.ts` |
| Rest med `.catch` | Linja er fjernet |
| Axe på løpesteget | Ny axe-test per tema for løpesteg 2 og for feilen under km-feltet |
| `completeOnboarding` på nytt | Testen sjekker at profilen og radene er som før |
| Feiltekster i «Rediger profil» | Testen sjekker meldingen for ugyldige svar, og km-feilen både i forhåndsvisningen og ved lagring |
| `if (count > 0)` | Fjernet. Økta åpnes og skannes alltid |

**Kontroll:**

- Vitest: 566 bestått, 1 hoppet over (som før), mot Postgres fra `docker compose`.
- Playwright `onboarding`, `uke`, `profile-edit` og `demo`: alle bestått. Axe-testen i `demo.spec.ts` (lys) feiler av og til når testene går i parallell. Det samme skjedde i del 2a. Feilen er `target-size` på et kort under fanelinja, og testen består alene (6 av 6). Den er utenfor Epic 2 og står som et åpent punkt i sesjonsloggen.
- `npm run lint`, `npm run format:check` og `tsc --noEmit` er grønne.
- Testene feiler som de skal når koden brytes: tre av de fire testene i `week-view.test.ts` feiler uten banneret, kortet eller den tomme uka. Testen for «Lagre endringer» og «Bekreft» feiler uten sjekken av innlogging.

## Del 2c: restfilene

**Utført av:** Emilie Tingstad med Claude Code (`bmad-code-review`), 2026-12-04.

**Resultat:** 0 til beslutning, 4 å rette, 0 utsatt, 12 avvist (etter at like funn fra flere lag er slått sammen). Alle 4 funn er rettet på branchen (se «Rettet» under del 2c). Diffen er `0ebe801..fdc561e` for `src/proxy.ts`, `src/shared/lib/dates.ts`, `playwright.config.ts` og `README.md`: 4 filer, 35 linjer lagt til og 3 fjernet. Det er filene ingen av de andre delene dekket. Hvert funn er etterprøvd mot koden på `chore/code-review-epic-2-del-2c`, som er `main` (`7c81fbe`) med rettelsene fra del 1, 2a og 2b. Koden i diffen er liten og har tester (`tests/engine/dates.test.ts:71-92` og `tests/e2e/onboarding.spec.ts:182-193`). De fleste funnene gjelder README, som er skrevet story for story og ikke oppdatert når senere storyer endret appen.

### Å rette

- [x] [Review][Patch] **medium: README beskriver appen slik den var før Epic 3 og 4.** [`README.md:11`, `README.md:68`, `README.md:88`]
  - Statuslinja lister alle storyene til og med 4.5, men slutter med «Selve treningsflytene kommer i de neste storyene».
  - «Ukeplanen» sier «X er 0 til logging kommer i Epic 3» og at neste uke har «de samme øvelsene, settene og distansene til logging og progresjon kommer i Epic 3». Avsnittene under (Story 3.3 og 3.4) sier at telleren teller fullførte økter og at neste uke bygger på loggene.
  - «Ukeplanen» sier at programmet og første uke lages første gang en bruker med profil åpner Uke. Etter Story 2.4 lager onboarding dem, og Uke gjør det bare når de mangler.
  - «Slette kontoen» sier «senere planer, logger og meldinger». De finnes nå.
  - Sensor leser README (kriterium 6), og teksten motsier seg selv.
  - Fra Blind Hunter og Acceptance Auditor. Linje 88 ble funnet under etterprøvingen.
- [x] [Review][Patch] **low: Lista over migreringer i README er ufullstendig.** [`README.md:70`]
  - Avsnittet nevner tabellene fra `0003_plan_tables` uten å nevne migreringen, og lista stopper på `0007`. `0008_coach_chat` til `0011_reduced_run_full_distance` mangler. Det finnes 12 migreringer.
  - Fra Blind Hunter.
- [x] [Review][Patch] **low: README sier ikke at loggede vekter følger med til et nytt styrkeprogram.** [`README.md:84`]
  - Spec 2.7: «Ja, nytt program» gir «new exercises where the library has alternatives, and logged loads carried over». README nevner bare nye øvelser.
  - Fra Acceptance Auditor.
- [x] [Review][Patch] **low: `isoWeekday` returnerer `number`, så fire kall må caste til `Weekday`.** [`src/shared/lib/dates.ts:43`]
  - `src/features/plan/week.ts:111`, `src/shared/engine/changes.ts:316` og `:337` og `src/shared/engine/plan.ts:405` har `as Weekday`. Funksjonen gir alltid 1–7, så returtypen kan være `1 | 2 | 3 | 4 | 5 | 6 | 7`, og kastene kan fjernes. Et nytt kall som glemmer kastet, gir en typefeil.
  - Fra Blind Hunter.

### Avvist

**Blind Hunter**

- `false` Demosetningen «Planer, logger og coach-scenarier for demoprofilene kommer med Epic 2–4» er ikke oppdatert: den er skrevet om i Story 3.5 og beskriver nå den loggede demouka (`README.md:48`).
- `false` `addDays` og `isoWeekday` mangler tester: `tests/engine/dates.test.ts:71-92` tester overgang mellom måneder og år, skuddag, negative dager, mandag og søndag og en ugyldig dato. Testen ligger i del 1 (`tests/engine`).
- `false` README sier at en bruker uten profil sendes til `/onboarding`, men `proxy.ts` gjør det ikke: det gjør layoutene (`src/app/(app)/layout.tsx:16` og `src/app/(okt)/layout.tsx:12`). Proxyen sjekker bare om det finnes en øktcookie.
- `low` Spørsmålet om nytt program kommer bare i uke 9, så en bruker som ikke åpner appen den uka, får det aldri: spec 2.7 sier dette («No question in week 10 and later», R13). Rettelsen er å endre spec-en.
- `low` `expect`-timeouten på 15 s gjelder hele suiten, ikke bare onboarding: valget står i spec 2.4, og testene fra Epic 3 og 4 går nå med den. Den gjør bare en feilende test tregere.
- `low` `addDays` sjekker ikke at `days` er et heltall: alle 18 kall i `src` sender heltall, og `NaN` gir `RangeError` fra `toISOString`. Samme funn som hos Edge Case Hunter.

**Edge Case Hunter**

- `low` `addDays` med brøk, `NaN` eller `Infinity`: se over.
- `low` `addDays` utenfor år 0000–9999 gir en feil streng: alle kall legger til noen dager eller uker rundt dagens dato.

**Acceptance Auditor**

- `false` README sier ikke at ukene telles fra 1 i et nytt program: «nytt program fra i dag» og «fra programmets andre uke» (`README.md:68`) sier det.
- `false` Matcheren i `proxy.ts` mangler `/okt`: den ble lagt til i Story 3.1 og står i fila (`src/proxy.ts:18`). Omdirigeringen til onboarding ligger i layoutene (se over).
- `low` `expect`-timeouten er global: samme funn som hos Blind Hunter.
- `low` Statuslinja sier at treningsflytene kommer: stemte da Epic 2 var ferdig, og er tatt med i det første funnet under «Å rette».

**Verification Gap**

- Ingen hull. `/onboarding` i matcheren er dekket av `tests/e2e/onboarding.spec.ts:182-193`, og datofunksjonene av `tests/engine/dates.test.ts:71-92`.

### Rettet

| Funn | Rettelse |
| --- | --- |
| README fra før Epic 3 og 4 | Statuslinja viser til `epics.md` i stedet for å si at treningsflytene kommer. «Ukeplanen» sier at onboarding lager programmet, og at Uke bare gjør det når det mangler. «X er 0 til logging …» er fjernet, og ny uke er beskrevet med vekter, repetisjoner og distanser justert etter loggene. «Slette kontoen» lister det som faktisk slettes |
| Migreringer i README | En tabell med alle migreringene etter Epic 1, `0003` til `0011`, med story og hva hver legger til |
| Vekter til nytt program | README sier at øvelser som beholdes, tar med seg vektene du har logget. Etterprøvd i `src/features/plan/renewal.ts:101` |
| `isoWeekday` | Returtypen er `IsoWeekday` (`1 \| 2 \| … \| 7`), med ett kast inne i funksjonen. De fire `as Weekday` og to ubrukte importer er fjernet |

**Kontroll:**

- `tsc --noEmit` er grønn. Den lokale `node_modules` manglet `@anthropic-ai/sdk` og ble installert på nytt med `npm ci`. Låsefila er uendret.
- Vitest `tests/engine`: 219 bestått.
- ESLint og Prettier er grønne for de endrede filene.
