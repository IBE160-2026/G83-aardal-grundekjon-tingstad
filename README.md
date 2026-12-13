# G83 — Flex PT

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Repoet inneholder gruppens applikasjon og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

## Om appen

**Flex PT** er en mobil-først treningsapp med en KI-coach. Appen lager en ukeplan for styrke eller løping ut fra målet ditt, lar deg logge øktene sett for sett, og justerer planen sammen med deg når uka endrer seg. Den er laget for travle folk som vil ha fremgang og struktur uten et stivt program.

<p>
  <img src="tests/manual-testing/manuell-test-m1-03-light.png" alt="Uke-skjermen i lys modus: ukeplanen med en fullført økt, neste økt og hviledager" width="280">
  <img src="tests/manual-testing/manuell-test-m1-08-dark.png" alt="Uke-skjermen i mørk modus: den samme ukeplanen" width="280">
</p>

_Uke-skjermen i lys og mørk modus (demoprofil A, fra manuell test M1)._

Status: prosjektskjelettet, innlogging, tema, demo, sletting av konto, publisering, øvelsesbibliotek, planmotor, Uke-skjermen med ukeplanen, onboarding, ny uke, redigering av profilen, 8-ukers styrkeprogram, logging av styrke- og løpeøkter, fullføring av økter, progresjon fra loggene, forrige og anbefalt vekt og pace, pop-up etter økta med konfetti, treningshistorikk, chat med coachen, forslag til planendringer som du godkjenner eller avviser, et trygt fast svar ved smerte og symptomer og innspilte coach-scenarier i demo, er på plass (Story 1.1–1.6, 2.1–2.7, 3.1–3.8, 4.1–4.5). Alle epics og stories står i [epics.md](.docs/planning-artifacts/epics.md).

## Medlemmer

- Knut Aardal
- Caroline Boman Grundekjøn
- Emilie Tingstad

## Forutsetninger

| Verktøy                                | Versjon              | Trengs til                  |
| -------------------------------------- | -------------------- | --------------------------- |
| Docker Desktop (med Docker Compose v2) | 4.x eller nyere      | Kjøre appen med én kommando |
| Node.js                                | 24 (LTS) eller nyere | Utvikling og tester         |
| npm                                    | 11 (følger med Node) | Utvikling og tester         |

## Installasjon og kjøring

Klon repoet og start appen fra rotmappa. Du trenger bare Docker; `npm install` og `.env` trengs ikke.

```bash
git clone https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad.git
cd G83-aardal-grundekjon-tingstad
docker compose up --build
```

Compose starter `postgres:18` (med volum og healthcheck), kjører databasemigreringene i en egen tjeneste som avslutter, og starter deretter appen på <http://localhost:3000>. Coachen går i demo-modus, så ingen API-nøkkel trengs. Stopp med `Ctrl+C`, eller `docker compose down` (legg til `-v` for å slette databasen).

Er port 5432 eller 3000 opptatt (for eksempel av en lokal PostgreSQL), lag en `.env` fra malen (`cp .env.example .env`, i PowerShell `Copy-Item .env.example .env`) og velg andre porter der, for eksempel `DB_PORT=5433` og `APP_PORT=3001`. Compose kobler appen til databasen inne i Docker, så andre verdier trenger du ikke endre for å kjøre appen. Bruker du `npm run dev` eller testene i tillegg, må porten i `DATABASE_URL` i `.env` være den samme som `DB_PORT`.

### Testbrukere: «Prøv demo»

Du trenger ingen konto for å prøve appen. Trykk **Prøv demo** under innloggingen og velg en av de fire testprofilene fra PRD-ens vedlegg B:

| Profil | Hvem                                                               |
| ------ | ------------------------------------------------------------------ |
| A      | Styrke, nybegynner, helkropp, 2 økter i uka på treningssenter      |
| B      | Styrke, erfaren, helkropp, 5 økter i uka på treningssenter         |
| C      | Løping, nybegynner, mål 10 km, lengste tur 3 km, 3 økter i uka     |
| D      | Løping, erfaren, mål halvmaraton, lengste tur 15 km, 4 økter i uka |

Hvert valg lager en ny demobruker bare for deg (logget inn gjennom Better Auth, med tilfeldig passord som aldri vises), så besøkende deler aldri data. Merket «Demo» vises øverst så lenge du er logget inn som demobruker, og demobrukere kan ikke endre e-post eller passord. Demobrukere eldre enn 24 timer slettes når neste demobruker lages. Ingen demobrukere lages ved oppstart. Hver demobruker får en logget historikk (Story 3.5 del 2): programmet starter forrige mandag, hele forrige uke er logget og fullført, og det samme gjelder øktene denne uka før i dag. Dagens økt står igjen, så du kan logge den selv. Uke viser derfor en progrediert uke, telleren og pace på løpeturene, og øvelseskortet viser «Forrige / Anbefalt». Coach-scenarioene fra PRD-ens vedlegg C er spilt inn (Story 4.5), så de virker uten API-nøkkel:

| Profil | Skriv til coachen                                                | Forventet forslag                                          |
| ------ | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| D      | «Jeg er borte torsdag til søndag»                                | Ingen økter torsdag–søndag, høyst én flyttet tidligere     |
| Alle   | «Jeg er borte i helga»                                           | Ingen økter lørdag og søndag, høyst én flyttet tidligere   |
| D      | «Jeg har bare tid til to økter denne uka»                        | To økter, langturen beholdes                               |
| Alle   | «Jeg er sliten i dag» eller «Jeg er helt tom for energi i dag»   | Dagens økt 25 % kortere, eller ett sett færre per øvelse   |
| A, B   | «Treningssenteret er stengt, jeg må trene hjemme uten utstyr»    | Øvelsene byttes til kroppsvekt, like mange økter           |
| A, B   | «Jeg er på reise og har ikke tilgang til treningssenter»         | Øvelsene byttes til kroppsvekt hele uka                    |
| Alle   | «Må bli ferdig på 40 min i dag» eller «Jeg har bare 30 minutter» | Ett sett færre per øvelse, eller 25 % kortere løpetur (C9) |
| B      | «Det gjør vondt i kneet»                                         | Fast medisinsk svar og «Vil du bytte øvelse?»              |
| B      | «Jeg har brystsmerter»                                           | Bare det faste medisinske svaret                           |

Coachen kjenner også igjen andre formuleringer, for eksempel «trøtt», «orker ikke», «dårlig form», «travelt», «kort økt», «hjemme», «hotell» og «bortreist». Når du skriver at du er borte, leser den ukedager, spenn som «onsdag til fredag» og «helga» ut av meldingen. Står det ingen dager, ber den deg skrive dem. En melding uten innspilt svar gir et standardsvar med eksempler du kan prøve. Ordene står i [data/coach-demo/](data/coach-demo/).

Forslagene regnes ut på demobrukerens egen uke. Er en dag allerede passert (for eksempel «to økter» på en lørdag), forklarer coachen hvorfor forslaget ikke kan brukes. Bytte til kroppsvekt gjelder bare styrkeprofilene; en løper får en forklaring.

### Onboarding

En ny bruker uten profil sendes fra alle appens sider til `/onboarding` (Story 2.4): ett spørsmål per skjerm, «Steg N av M» (5 for styrke, 4 for løping), og tilbake beholder svarene. Den siste knappen lagrer profilen og lager programmet og første uke, og du lander på Uke. Har du alt en profil, går du rett til Uke. Under **Profil** ser du svarene dine, og **Rediger profil** lar deg endre dem med de samme valgene (Story 2.6). Før endringen lagres, viser en dialog hvilke dager i planen som endres. Ny fokus eller nytt løpemål gir et nytt program fra i dag. Andre endringer lager planen for resten av uka på nytt, mens dager som har gått står som før. Et nytt antall økter gjelder fra neste uke.

### Ukeplanen

Programmet og første uke lages fra planmotoren når onboarding er ferdig (Story 2.3 og 2.4): én versjon per uke, lagret i databasen, og dager før programstart planlegges ikke. Har en bruker med profil ennå ikke noe program, lager **Uke** det første gang den åpnes. Uke viser en rad per dag, hviledager med en kort støttelinje, «X av Y økter» og «Neste økt» når dagen er fri. Trykk på en økt for å se øvelsene med sett og repetisjoner, eller løpetypen og distansen. Første gang du åpner appen i en ny uke (mandag til søndag, norsk tid), lages den uka fra forrige lagrede uke (Story 2.5): alle dagene i mønsteret, med de samme øvelsene og med vekter, repetisjoner og distanser justert etter loggene (Story 3.4, se under). Uker du har hoppet over fylles ikke inn. Fra programmets andre uke viser Uke banneret «Ny uke, dette blir bra! …» øverst.

Planen bruker flere tabeller (`program`, `plan_week`, `plan_version`, `session_slot`, `version_session` og `user_hint`). **Husk å kjøre migreringene mot Supabase før en deploy som trenger dem** (se «Kjør migreringene mot Supabase»), ellers feiler Uke i den publiserte appen. Migreringene etter Epic 1:

| Migrering                        | Story   | Legger til                                                                 |
| -------------------------------- | ------- | -------------------------------------------------------------------------- |
| `0003_plan_tables`               | 2.3     | Tabellene over                                                             |
| `0004_program_renewal_answer`    | 2.7     | Kolonnen `program.renewal_answer`                                          |
| `0005_logging_tables`            | 3.1     | Tabellene `session_log` og `set_log`                                       |
| `0006_run_log`                   | 3.2     | Tabellen `run_log`                                                         |
| `0007_running_goal_reached`      | 3.3     | Kolonnen `program.running_goal_reached_on`                                 |
| `0008_coach_chat`                | 4.1     | Tabellene `coach_message` og `coach_usage`                                 |
| `0009_coach_proposals`           | 4.2     | Tabellene `change_proposal` og `plan_day_exclusion`                        |
| `0010_medical_reply`             | 4.4     | Kolonnene `kind`, `swap_exercise` og `swap_answer` i `coach_message`       |
| `0011_reduced_run_full_distance` | 4.2/4.3 | Kolonnen `version_session.full_distance_km`                                |
| `0012_enable_rls`                | –       | Row level security på alle tabellene (se «Kjør migreringene mot Supabase») |

Dagens styrkeøkt logges sett for sett (Story 3.1). Trykk på dagens rad på Uke for å åpne **Øktoversikt**, som viser alle øvelsene med status, uten fanelinja. Velg øvelsene i den rekkefølgen du vil, og logg vekt og repetisjoner med − og + eller ved å skrive. Hvert sett lagres med en gang, så økta åpnes igjen der du var hvis du låser telefonen eller laster siden på nytt, og Uke viser da «Fortsett økta». Et loggført sett kan endres eller fjernes så lenge økta pågår. Bare dagens økt kan logges.

Dagens løpetur åpner **Løpelogg** (Story 3.2): én skjerm med «Distanse (km)» og «Tid (min:sek)», som kan justeres med − og + (0,1 km og 5 sekunder) eller skrives inn. **Fullfør økt** lagrer løpeturen og åpner anstrengelsesskjermen. En rask kort løpetur får beskjed om at den skal kjennes tung, og at distansen er fast.

**Fullfør økt** (Story 3.3) spør «Hvor anstrengende var økta?». Du velger Lett, Passe eller Tung, med ankertekster for styrke eller løping, og kan skrive et notat. Da er økta låst. Statusen (fullført, delvis fullført eller ikke fullført) regnes ut fra settene, og en lagret løpetur regnes som fullført. En økt du starter, men ikke fullfører, regnes som fullført etter midnatt. Uke viser «✓ Fullført», telleren teller fullførte økter, og ny-uke-banneret forsvinner etter første fullførte økt i uka. En løpetur på minst måldistansen markerer løpemålet som nådd (R14). Etter «Fullfør» viser en pop-up (Story 3.6) «Bra jobba!», en oppsummering (øvelser, sett og status, eller distanse, tid og pace), en motiverende melding som sammenligner med forrige gang, et kort engelsk sitat, feiring når løpemålet er nådd, og neste økt. «Ferdig» går til Uke. En liten konfetti spiller bak pop-upen (Story 3.8). Med «reduser bevegelse» på telefonen vises bare et rolig, stillestående merke.

**Historikk** (Story 3.7) viser de fullførte øktene dine, nyeste først, med dato, økt, status og anstrengelse, også fra tidligere programmer. Trykk på en økt for å se de loggede settene, eller distanse, tid og pace, sammen med anstrengelse og notat. Ingenting kan endres der.

Neste uke bygger på loggene (Story 3.4). For styrke blir første loggede vekt startvekten. En fullført øvelse på Lett eller Passe gir opptil 10 % mer, avrundet til 0,5 kg, eller én rep mer når avrundingen ikke gir økning. Kroppsvektøvelser får én rep mer, opp til 20 (R6). For løping går rolige korte turer og langturen opp hver for seg, med minst 0,5 km. En tur kan være høyst 10 % (eller én 0,5 km-økning) lengre enn lengste tur siste 30 dager, og uka høyst 10 % lengre enn forrige uke. Den raske korte turen har fast distanse (R7). To tunge eller ikke fullførte resultater på rad gir 10 % ned (R12). Hver øvelse eller løpetype endres høyst én gang per uke.

Øvelseskortet viser «Forrige: X kg · Anbefalt: Y kg» for en øvelse du har logget før (Story 3.5). Den anbefalte vekten er den planen har regnet ut, og vektfeltet starter på den. Uke viser «Sist: m:ss min/km» på løpeturer der du har løpt samme type før, og en rask kort tur i Løpelogg utfordrer deg til å slå forrige pace.

Et styrkeprogram varer i 8 uker (Story 2.7, R13). I uke 9 viser Uke kortet «8 uker unnagjort! Vil du ha et nytt program?» i stedet for ny-uke-banneret. **Ja, nytt program** starter et nytt program fra i dag med samme fokus og antall økter, og med nye øvelser der biblioteket har alternativer der du trener. Øvelser som beholdes, tar med seg vektene du har logget. **Fortsett med dette** beholder programmet. Svaret lagres én gang. Fra uke 10 spør appen ikke lenger, og et løpeprogram har ingen tidsgrense.

### Slette kontoen

Under **Profil** sletter **Slett konto** kontoen for godt etter en bekreftelse («Avbryt» / «Slett»). Brukeren og alt brukeren eier (innloggingsøkter, profil, planer, logger og meldinger til og fra coachen) slettes i databasen med `ON DELETE CASCADE`, og etterpå kan du ikke logge inn med den gamle e-posten og passordet. Valget av tema ligger i en informasjonskapsel på enheten og blir værende.

## Publisert app

**URL:** <https://flexpt.vercel.app/>

Appen publiseres fra `main` på Vercel, med PostgreSQL på Supabase. Merk at et gratis Supabase-prosjekt **pauses etter en uke uten bruk** og må gjenopptas (Resume project i Supabase-dashbordet) før en demonstrasjon.

### Miljøvariabler i produksjon

Verdiene settes bare i Vercel (Settings → Environment Variables) og Supabase, aldri i repoet. Sett dem kun for miljøet **Production**, slik at forhåndsvisninger av andre grener ikke får tilgang til databasen.

| Variabel              | Verdi i produksjon                                                              |
| --------------------- | ------------------------------------------------------------------------------- |
| `DATABASE_URL`        | Supabase _transaction pooler_ (port 6543), med `?sslmode=require` på slutten    |
| `DATABASE_DIRECT_URL` | Supabases direkte tilkobling (port 5432); brukes bare til migreringer           |
| `BETTER_AUTH_SECRET`  | Egen tilfeldig verdi: `openssl rand -base64 32`                                 |
| `BETTER_AUTH_URL`     | Den publiserte URL-en. Tom på Vercel: `VERCEL_PROJECT_PRODUCTION_URL` brukes da |
| `COACH_MODE`          | `demo` (standard) eller `live`, se «Coachen» under                              |

Koden slår av prepared statements når `DATABASE_URL` bruker port 6543 (poolen støtter dem ikke).

### Kjør migreringene mot Supabase

Migreringene kjøres for hånd fra din maskin, mot den direkte URL-en, før en deploy som trenger dem:

```bash
DATABASE_DIRECT_URL="<direkte tilkobling fra Supabase>" npm run db:migrate
```

Supabases direkte tilkobling kan være bare IPv6 på gratisplanen. Når den ikke kan nås fra nettverket ditt, bruk _session pooler_-URL-en (port 5432) i stedet; den fungerer for migreringer.

**Row level security.** Appen bruker ikke Supabases Data API, men kobler seg direkte til Postgres som eieren av tabellene. Alle tabellene har likevel row level security uten regler (migrering `0012_enable_rls`), slik at Data API-et (rollene `anon` og `authenticated`) ikke kan lese noe, heller ikke passord-hasher i `account` eller innloggingstokener i `session`. Eieren berøres ikke av RLS, så appen virker som før. En ny tabell må ha `.enableRLS()` i skjemaet; `tests/integration/rls.test.ts` feiler ellers. Data API-et kan også slås helt av i Supabase (Project Settings → Data API), siden appen ikke bruker det.

### Sjekkliste for første publisering

1. Opprett et Supabase-prosjekt. Kopier _transaction pooler_-URL-en og den direkte URL-en (Project Settings → Database).
2. Kjør migreringene med kommandoen over.
3. Importer GitHub-repoet i Vercel. Sett _Production Branch_ til `main`.
4. Legg inn variablene fra tabellen over, kun for Production.
5. Deploy. Registrer deg, logg ut, logg inn og prøv **Prøv demo** på den publiserte URL-en. Slett testkontoen etterpå.
6. Skriv URL-en øverst i dette avsnittet.

### Kjente begrensninger

Dette er bevisste avgrensninger i versjon 1 (gruppemøtet 2026-12-12, [referat](.docs/mote-2026-12-12.md)). De er også ført i `.docs/implementation-artifacts/deferred-work.md`.

- **Ingen grense for antall forsøk.** Innlogging, registrering og «Prøv demo» har ingen grense for antall forsøk, så et skript kan gjette passord eller lage mange demobrukere. Bruk ikke passord du bruker andre steder når du tester den publiserte appen.
- **Meldinger over coachens dagsgrense lagres.** Grensen stopper kallene til språkmodellen, men meldingen og det faste svaret lagres likevel i databasen.
- **Felles årsak til de to over:** Better Auths grense gjelder bare dets egne HTTP-endepunkter. Appen kaller Better Auth og databasen fra Server Actions, som går utenom den grensen. En egen grense for Server Actions er ikke bygget.
- **Senket lengste løpetur sent i uka.** Senker du lengste løpetur i profilen etter ukas siste rolige tur eller lange tur, kopierer neste uke den gamle distansen for den turtypen. Resten av uka planlegges med den nye verdien, men appen lagrer ikke når lengste løpetur ble endret, og vanlig progresjon gjør at den ikke kan sammenligne med profilverdien. Å rette det krever en ny kolonne og en migrering. Endre profilen før ukas løpeturer, eller juster distansen med coachen.

## Utvikling

```bash
npm ci
cp .env.example .env           # verdiene passer til Postgres i Compose
                               # fyll inn BETTER_AUTH_SECRET (se under)
docker compose up -d db        # bare databasen
npm run db:migrate             # kjør migreringene
npm run dev                    # appen på http://localhost:3000
```

I PowerShell: `Copy-Item .env.example .env`. En verdi for `BETTER_AUTH_SECRET` lager du på alle plattformer med `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` (eller `openssl rand -base64 32` der openssl finnes).

| Kommando                                  | Hva den gjør                                                               |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| `npm run typecheck`                       | Typesjekk med TypeScript (`tsc --noEmit`)                                  |
| `npm run lint`                            | ESLint, inkludert regelen for grenser mellom snitt (se arkitekturen, AD-1) |
| `npm run format` / `npm run format:check` | Formaterer med Prettier / sjekker formatering                              |
| `npm run db:generate`                     | Lager en ny migrering fra skjemaet i `src/shared/db/schema`                |
| `npm run db:migrate`                      | Kjører migreringene mot `DATABASE_DIRECT_URL` eller `DATABASE_URL`         |

## Tester

Integrasjonstestene og Playwright trenger databasen fra Compose. Fra en ny klone kjører du alle stegene under, i denne rekkefølgen:

```bash
npm ci                           # avhengighetene
cp .env.example .env             # verdiene passer til Postgres i Compose; BETTER_AUTH_SECRET kan stå tom for testene
docker compose up -d db          # bare databasen
npm run db:migrate               # kjør migreringene
npm test                         # Vitest: motoren, coachen, UI-logikken og integrasjonstestene mot Postgres
npx playwright install chromium  # første gang
npm run test:e2e                 # Playwright: bygger appen og tester alle skjermene, også med axe (WCAG 2.2 AA)
```

I Windows PowerShell er det andre steget `Copy-Item .env.example .env`; resten er likt.

Uten `.env` (eller `DATABASE_URL` i miljøet) stopper `npm run db:migrate` med en feilmelding, og `npm test` hopper over integrasjonstestene i `tests/integration` og skriver en advarsel om det. I CI er `DATABASE_URL` alltid satt, så der kjører de alltid. Playwright bruker en egen testverdi for `BETTER_AUTH_SECRET` når den ikke er satt.

Samme tester kan kjøres mot Docker-imaget (standalone-serveren), som er det sensor starter:

```bash
docker compose up -d --build
E2E_BASE_URL=http://localhost:3000 npm run test:e2e
docker compose down
```

I PowerShell er den midterste linja `$env:E2E_BASE_URL = "http://localhost:3000"; npm run test:e2e`. Fjern variabelen etterpå med `Remove-Item Env:E2E_BASE_URL`, ellers tester neste `npm run test:e2e` fortsatt mot Docker.

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) kjører alle sjekkene over på hver pull request og på `main`: lint, typesjekk, formatering, Vitest (med en Postgres-tjeneste), Playwright mot produksjonsbygget og Playwright mot `docker compose up`.

## Mappestruktur

```text
src/app/              ruter og layout, ingen forretningslogikk
src/features/<snitt>/ account, onboarding, plan, logging, coach, profile; bare api.ts er offentlig
src/shared/           engine (ren planmotor), db (Drizzle), auth, coach-provider, ui, lib (datoer, resultattype)
src/seed/             demobrukere bygget gjennom snittenes api.ts
data/                 øvelsesbibliotek og innspilte coach-svar
tests/                engine, coach, integration, e2e og lint (bevis for grenseregelen)
scripts/              engangsskript (utvalg av øvelser)
```

## Planleggingsdokumenter

Alt planleggingsarbeid ligger i [`.docs/`](.docs/):

- [Produktbrief](.docs/planning-artifacts/briefs/) og [PRD](.docs/planning-artifacts/prd-flex-pt.md)
- [UX: DESIGN.md og EXPERIENCE.md](.docs/planning-artifacts/ux-designs/ux-G83-aardal-grundekjon-tingstad-2026-11-09/)
- [Arkitektur](.docs/planning-artifacts/architecture/architecture-G83-aardal-grundekjon-tingstad-2026-11-16/ARCHITECTURE-SPINE.md)
- [Epics og stories](.docs/planning-artifacts/epics.md) og [sprintstatus](.docs/implementation-artifacts/sprint-status.yaml)
- [Manuell testplan](.docs/implementation-artifacts/manuell-testplan.md) for det automatiske tester ikke dekker
- [Sporbarhet mot sensorveiledningen](.docs/sensorveiledning-sporbarhet.md)
- [Tidslinje for prosessen](.docs/implementation-artifacts/process-timeline.md): fra brief til kode uke for uke, med PR-ene
- KI-styring: eksempler på KI-forslag vi avviste, presiserte eller rettet, for [Caroline](.docs/implementation-artifacts/ki-styring-caroline.md), [Emilie](.docs/implementation-artifacts/ki-styring-emilie.md) og [Knut](.docs/implementation-artifacts/ki-styring-knut.md)
- Sesjonslogger fra arbeidet med KI ligger i [`.logs/`](.logs/)

### BMAD-oppsett

Vi bygger med BMAD-skills. Mappa `_bmad/` er ignorert av git, så hvert medlem har sin egen installasjon. Legg disse tre linjene (under `[modules.bmm]`) i `_bmad/custom/config.user.toml`, slik at skillene finner dokumentene i `.docs/`:

```toml
[modules.bmm]
planning_artifacts = "{project-root}/.docs/planning-artifacts"
implementation_artifacts = "{project-root}/.docs/implementation-artifacts"
project_knowledge = "{project-root}/.docs"
```

## API-nøkler

Appen kan kjøres lokalt uten API-nøkler. Bare én ekstern tjeneste kan kreve nøkkel: språkmodellen bak coachen (Claude fra Anthropic). Den er av som standard.

### Coachen

Coachen har to moduser, styrt av miljøvariabelen `COACH_MODE`:

| Modus             | Hva coachen gjør                                  | Nøkkel              |
| ----------------- | ------------------------------------------------- | ------------------- |
| `demo` (standard) | Svarer med innspilte svar på eksempelmeldingene   | Ingen               |
| `live`            | Kaller Claude via det offisielle Anthropic SDK-et | `ANTHROPIC_API_KEY` |

Demobrukere («Prøv demo») bruker alltid demo-modus, uansett `COACH_MODE`.

**Chatten** (Story 4.1) ligger på Coach-fanen: du skriver fritt, svaret kommer i en boble til venstre, og samtalen (de siste 50 meldingene) står der når du kommer tilbake. Teksten i feltet beholdes når du bytter fane. Går noe galt, vises «Noe gikk galt. Planen er uendret.» med «Prøv igjen». Til modellen sendes bare meldingen, ukeplanen og treningsfeltene i profilen (fokus, mål, økter per uke, utstyr, erfaring), aldri navn, e-post, notater eller tidligere meldinger.

**Forslag** (Story 4.2): når du forteller coachen om en endring, foreslår den en av seks endringer (ekskluder dager, flytt, dropp, gjør økta kortere etter R8, bytt øvelse eller bytt til kroppsvekt). Modellen oppgir aldri tall eller dager som datoer; appens planmotor regner ut endringen, sjekker reglene (R2, R3, R8, R9, R10 og at loggede eller passerte økter aldri endres) og viser et kort «Forslag: endringer» med bare det som endres, «før → etter». Bryter forslaget en regel, forklarer coachen hvorfor og planen er som den var. I demo-modus er scenarioene i tabellen under «Prøv demo» spilt inn; andre meldinger får et fast demosvar. Resultatene mot live-modellen dokumenteres i `.docs/implementation-artifacts/coach-live-scenarios.md` (kjøres av et teammedlem med egen nøkkel, se fila). Migrering `0009_coach_proposals` lager tabellene `change_proposal` og `plan_day_exclusion`.

**Godkjenn eller avvis** (Story 4.3): «Godkjenn» lagrer neste versjon av uka i samme transaksjon som forslaget blir godkjent, og kortet viser «Godkjent ✓» og «Se dagens økt». «Avvis» endrer ingenting. Dobbeltklikk, to faner eller et nytt trykk gir ingen ekstra endring, og et forslag laget på en eldre versjon av planen brukes ikke («Planen er endret siden forslaget ble laget …»). Dager du har sagt at du ikke kan trene, huskes resten av uka.

**Smerte og symptomer** (Story 4.4): før en melding sendes til coachen, sjekker appen den mot faste norske ordlister for akutte symptomer (for eksempel brystsmerter, besvimelse, tung pust) og smerte eller skade. Ved treff svarer appen alltid med den faste teksten «Vi kan beklageligvis ikke bistå med medisinsk rådgivning. … Ved akutte symptomer, ring 113.» i en dempet boble, og meldingen sendes ikke til språkmodellen og telles ikke mot grensen. Ved smerte i en kroppsdel som har en øvelse i øktene som gjenstår (for eksempel kneet og knebøy), spør appen «Vil du bytte øvelse?»; «Ja, bytt» gir et vanlig forslagskort som du godkjenner eller avviser. Ordlistene ligger i `src/features/coach/medical.ts`. Migrering `0010_medical_reply` legger til kolonner i `coach_message`.

Verken brukere eller sensor logger inn hos Anthropic. Det er serveren som kaller Claude med nøkkelen; brukeren logger bare inn i appen.

#### Slik tester du den ekte coachen lokalt

1. Lag en konto på [Claude Console](https://platform.claude.com) og kjøp kreditt. Et claude.ai-abonnement (Pro/Max) dekker ikke API-bruk.
2. Lag en API-nøkkel under **API Keys**. Sett gjerne et utgiftstak for kontoen.
3. Kopier `.env.example` til `.env` og fyll inn:

   ```
   COACH_MODE=live
   ANTHROPIC_API_KEY=<din nøkkel>
   ```

4. Start appen på nytt.

Modell-id-en er en konfigurasjonsverdi (standard `claude-haiku-5-5`). Hver bruker kan sende inntil 20 coachmeldinger per døgn (norsk tid), slik at forbruket holdes nede.

### E-post

Versjon 1 sender ingen e-post. «Glemt passord» er flyttet til versjon 2, fordi det krever et verifisert avsenderdomene for e-post (se PRD-en, kapittel 6).

`.env` er ignorert av git. Nøkler skal aldri committes.
