# Kodegjennomgang: Epic 4 (Coach)

**Dato:** 2026-11-29 · **Utført av:** Caroline Grundekjøn med Claude Code (`bmad-code-review`) · **Modus:** full, mot spec 4.1–4.5

## Hva ble gjennomgått

- **Diff:** `7260ce8..3f37f58` på `main` (PR #58–#63, story 4.1–4.5), bare `src/` og `tests/`.
- **Utelatt:** de genererte migreringssnapshotene i `src/shared/db/migrations/meta/`.
- **Omfang:** 29 filer, om lag 4 750 linjer.

## Hvordan

Fire uavhengige gjennomganger kjørte parallelt. Hver hadde sin egen kontekst og så ikke de andres funn.

| Lag | Oppgave |
| --- | --- |
| Blind Hunter | Leste bare diffen, uten spec eller prosjektkontekst, og lette etter feil og mangler |
| Edge Case Hunter | Grensetilfeller og feilstier, og om commit-meldingenes påstander stemmer |
| Verification Gap | Oppførsel som ingen test ville fange hvis den ble ødelagt |
| Acceptance Auditor | Diffen mot akseptkriteriene og «Always»-reglene i spec 4.1–4.5 |

Hvert funn ble etterprøvd i koden før det fikk en dom: `high`, `medium`, `low` eller `false`. Funn med dommen `false` er avvist med begrunnelse. Det samme gjelder `low`-funn som brukere sjelden vil møte, og som det ville kostet mer kompleksitet å rette.

**Resultat:** 2 til beslutning, 14 å rette, 3 utsatt, 14 avvist. Begge beslutningene er tatt, og alle 14 er rettet på branchen `chore/code-review-epic-4` (se «Rettet» nederst).

## Funn

### Til beslutning

- [x] [Review][Decision] **`exclude_days` flytter en økt med lavere prioritet når langturen ikke får plass.**
  - Spec 4.2 sier: «den høyest prioriterte økten (langturen, ellers den tidligste) flyttes hvis R2, R3 og ekskluderingene holder. Høyst én flyttes; resten droppes.»
  - Koden (`src/shared/engine/changes.ts`, `ordered.some(moveToFreeDay)`) prøver i stedet hver økt i prioritert rekkefølge til én får plass.
  - Eksempel: profil D borte torsdag–søndag. Den rolige turen flyttes og langturen droppes. Etter spec-teksten skulle ingen vært flyttet.
  - Spørsmålet er om spec skal følges bokstavelig, eller om tolkningen skal godtas og føres i spec-en.
  - **Besluttet:** behold koden. Brukeren beholder én økt i stedet for null. Presisert i Spec Change Log i spec 4.2.
- [x] [Review][Decision] **Ordlistene for smerte gir falske treff og bommer på vanlige former.**
  - `classifyMedical` i `src/features/coach/medical.ts` matcher delstrenger.
  - **Falske treff:**
    - «Jeg vil gjøre strekkøvelser» og «Jeg har vært skadefri lenge» gir den faste R11-replikken, og coachen svarer aldri.
    - «Vondt i ryggen etter knebøy» tilbyr bytte for kne, fordi «kne» står først i lista.
    - «Jeg har ikke vondt lenger» regnes som smerte.
  - **Bom:**
    - «vondt i knærne» kjenner ikke igjen kneet, fordi «kne» ikke står i «knær».
    - Nakke, albue, håndledd og fot mangler som kroppsdeler.
  - Spørsmålet er hvor mye som skal strammes inn. Spec sier at lista heller skal fange for mye enn for lite (AD-11).
  - **Besluttet:** den bredere varianten. Treningsord og enkle negasjoner fjernes før smerte matches. Kroppsdeler matches fra starten av et ord, og den nærmeste vinner. Knær, nakke, albue, håndledd og fot er lagt til. Akutte symptomer matches fortsatt før noe fjernes.

### Å rette

- [x] [Review][Patch] **high: En melding kan bli stående som `pending` for alltid.** [`src/features/coach/chat.ts`, `sendMessage`]
  - Et unntak etter `claim()` blir aldri merket `failed`. Det kan komme fra databasefeil i `buildCoachContext`, `previewChanges`, `upcomingExercises` eller `answer`.
  - Hvert «Prøv igjen» gir da `busy`, og klienten viser «Noe gikk galt» igjen og igjen.
  - Etter en ny innlasting finnes ingen «Prøv igjen», fordi `lastFailed` bare ser `failed`.
- [x] [Review][Patch] **medium: «Prøv igjen» trekker fra dagsgrensen én gang til.** [`src/features/coach/chat.ts`, `countCoachMessage` etter `claim`]
  - Én request-id telles én gang per forsøk, ikke én gang totalt.
  - Et brudd hos leverandøren kan dermed bruke opp de 20 meldingene uten at brukeren får svar.
- [x] [Review][Patch] **medium: Full løpedistanse (R8) lagres ikke.** [`src/features/plan/week.ts`, `storeSessions`/`toPlannedSession`; `src/shared/engine/plan.ts:204`]
  - `fullDistanceKm` har ingen kolonne i `version_session`.
  - Etter en godkjent «reduser løpeturen» bygger neste uke på den reduserte distansen.
  - En ny reduksjon trekker 25 % fra den allerede reduserte distansen.
  - `fullSets` overlever fordi øvelsene lagres som JSON.
  - Commit-påstanden «neste uke kopierer fulle R8-verdier» stemmer bare for sett.
- [x] [Review][Patch] **medium: Godkjenning kan gjøre en annen endring enn kortet viste.** [`src/features/plan/changes.ts`, `applyChanges`; `src/features/coach/proposals.ts`]
  - Ved godkjenning kjøres motoren på nytt med dagens dato. Det eneste som sjekkes, er at uke og versjon er de samme.
  - `reduce_session` velger «dagens eller neste økt». Et forslag fra i går som godkjennes i dag, kan derfor redusere en annen økt enn kortet viste.
  - Rettelse: forslaget blir `stale` når de nye linjene ikke er like de lagrede.
- [x] [Review][Patch] **medium: Treningsvekt (`loadKg`) sendes til modellen.** [`src/features/coach/context.ts:30`, `src/shared/coach-provider/types.ts:14`]
  - Spec 4.1 sier at øvelser sendes med navn, sett og reps, og «ingenting annet» (AD-12).
- [x] [Review][Patch] **medium: Coachens regler er ikke testet med en logget økt (AD-8).** [`tests/integration/coach.test.ts`]
  - Ingen integrasjonstest logger en økt i dag eller senere.
  - Følgende er derfor aldri prøvd mot databasen:
    - at et forslag mot en logget dag forkastes
    - at en godkjenning etter logging blir `stale`
    - at bytteforslaget hopper over den loggede økta
- [x] [Review][Patch] **medium: Bytteforslaget etter smerte er ikke testet i grensesnittet.** [`tests/e2e/coach.spec.ts`]
  - Bare tilfellet uten forslag (brystsmerter) er testet.
  - Ingen test viser «Vil du bytte øvelse?», trykker «Ja, bytt» og ser forslagskortet komme.
- [x] [Review][Patch] **low: `swap_exercise` bruker reservemønsteret.** [`src/shared/engine/changes.ts`, `alternative`]
  - Spec 4.2 sier «samme mønster». Reservemønsteret gjelder bare `swap_to_bodyweight`.
- [x] [Review][Patch] **low: `exclude_days` med bare tidligere dager gir feil forklaring.** [`src/shared/engine/changes.ts:202`]
  - Brukeren får «ville ikke gjort noen forskjell» i stedet for forklaringen om at dagen er passert (`CHANGE_REASONS.past`, AD-8).
- [x] [Review][Patch] **low: `move_session` til samme dag gir en misvisende forklaring.** [`src/shared/engine/changes.ts`]
  - Brukeren får «Du har allerede en økt på …» i stedet for `CHANGE_REASONS.nothing`.
- [x] [Review][Patch] **low: `key={line}` på forslagskortet.** [`src/features/coach/components/proposal-card.tsx:77`]
  - To like linjer gir dupliserte React-nøkler. Indeksen er stabil, fordi lista aldri endres.
- [x] [Review][Patch] **low: «Se dagens økt» er ikke testet mot riktig økt.** [`tests/integration/coach.test.ts`, `tests/e2e/coach.spec.ts`]
  - Ingen test sjekker `todaySlotId` når en økt havner i dag, eller lenkens `href`.
- [x] [Review][Patch] **low: `coachDailyLimit()` er ikke testet.** [`src/features/account/usage.ts`]
  - Alle tester sender `limit` selv.
  - Om `COACH_DAILY_LIMIT` leses, og om ugyldige verdier faller tilbake til 20, er aldri prøvd.
- [x] [Review][Patch] **low: Tekst og grenser er duplisert mellom klient og server.** [`coach-chat.tsx`, `proposal-card.tsx`, `swap-offer.tsx`]
  - Disse finnes som kopier:
    - `maxLength={1000}`
    - «Skriv en melding til coachen.»
    - feilteksten (tre steder)
    - «Vil du bytte øvelse?»
  - Originalene ligger i `chat.ts` og `medical.ts`, som er `server-only`.
  - Endres teksten på serveren, viser klienten fortsatt den gamle.

### Utsatt

- [x] [Review][Defer] **En melding som er `pending` etter at serveren krasjet, kan ikke sendes på nytt.** [`src/features/coach/chat.ts`, `claim`]
  - Utsatt: spec 4.1 avviste dette ved gjennomgangen av spec-en. Unntak uten krasj rettes i patchen over.
  - Avgjøres med en tidsgrense: `pending` eldre enn for eksempel 2 minutter regnes som `failed`.
- [x] [Review][Defer] **Godkjenning og bytte leser loggede økter utenfor transaksjonen.** [`src/features/plan/changes.ts`, `compute`]
  - Utsatt: medium, ikke verifisert. Vinduet mellom lesing og skriving er kort.
  - Avgjøres med en test der en økt logges samtidig med godkjenningen, eller ved å la logging låse `plan_week`.
- [x] [Review][Defer] **Meldinger over dagsgrensen lagres likevel.** [`src/features/coach/chat.ts`]
  - Utsatt: samme rotårsak som den utsatte rate-limitingen i Epic 1. Grensen stopper kall til leverandøren, men ikke skriving til databasen.

### Avvist

- `false` **Smerteboblen bruker `bg-background`, ikke `surface`.** DESIGN.md sier `chat-bubble-pain: backgroundColor: '{colors.background}'`, så koden er riktig.
- `false` **Feilboblen deler teksten i to.** DESIGN.md sier at feilboblen har overskriften «Noe gikk galt» og teksten under. Koden følger det.
- `low` **`swap_to_bodyweight` gir tomt øvelsesnavn når id-en mangler i biblioteket.** Id-ene kommer fra biblioteket, så dette skjer ikke ved vanlig bruk.
- `low` **Godkjenning av et forkastet forslag gir en feil.** Forkastede forslag har ikke noe kort med knapper.
- `low` **En gjentatt godkjenning returnerer `todaySlotId: null`.** Klienten faller tilbake på sidens `todaySlotId`.
- `low` **`previewChanges` kan lagre en uke.** Dette gjør Uke-siden allerede. Det endrer ingen plan.
- `low` **Historikken kan starte midt i et meldingspar.** Det skjer bare ved melding nr. 50, og det er kosmetisk.
- `low` **Gamle forslagskort går aldri ut på tid.** Et trykk gir `stale`, og planen endres ikke.
- `low` **Et svar etter «Prøv igjen» havner langt fra spørsmålet.** Det skjer bare når nye meldinger er besvart i mellomtiden.
- `low` **«Ja, bytt» uten plan gir «ingen forskjell».** Det krever at brukeren ikke har noen plan, og da finnes ingen økter å bytte.
- `low` **En ny melding fjerner «Prøv igjen» på en tidligere feilet melding.** Brukeren kan skrive meldingen på nytt.
- `low` **C9-testen i Playwright sjekker km, ikke sett.** Spec 4.5 dokumenterer byttet til profil D. Sett er dekket i integrasjonstesten.
- `low` **Tenkeindikatoren og den deaktiverte send-knappen er ikke testet.** Koden er enkel, og indikatoren er en ren visning.
- `low` **`swap_to_bodyweight` bytter øvelser med `location` ulik `both`.** Biblioteket i `data/exercises` har bare `gym` (24) og `both` (26), så ingen hjemmeøvelse byttes ut.

## Rettet

Rettelsene ligger på branchen `chore/code-review-epic-4`, i fire commits:

| Commit | Hva |
| --- | --- |
| Story 4.1 | En melding som feiler etter at den er lagret, merkes `failed`. «Prøv igjen» teller ikke mot dagsgrensen. `loadKg` er fjernet fra det som sendes til modellen. Tekster og grenser er samlet i `src/features/coach/text.ts`. Forslagskortet bruker indeks som nøkkel. Enhetstest for `coachDailyLimit()`. |
| Story 4.2/4.3 | Godkjenning blir `stale` når linjene er endret. Full løpedistanse lagres (migrering `0011_reduced_run_full_distance`). `swap_exercise` bruker samme mønster. Passerte dager og flytting til samme dag gir riktig forklaring. |
| Story 4.4 | De bredere ordlistene, med ti nye tester for falske treff, negasjon og kroppsdeler. |
| Tester | Integrasjonstester for AD-8 med logget økt, «Prøv igjen» etter unntak, telling ved nytt forsøk, endrede linjer og `todaySlotId`. E2E for kne-smerte, «Ja, bytt» og forslagskortet. |

Migrering 0011 må kjøres mot Supabase før deploy.

Den eneste testen som endret forventning, er «only past days»: den forventet tidligere `CHANGE_REASONS.nothing` og forventer nå `CHANGE_REASONS.past`.
