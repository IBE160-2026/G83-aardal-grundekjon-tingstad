# Manuell testplan

**Sist oppdatert:** 2026-12-12 · **Gjelder:** FlexPT v1 (Epic 1–4)

Det meste testes automatisk. Vitest tester motoren, coachen og integrasjonen mot Postgres, og Playwright tester skjermflyt, tastatur, 320 px, 200 % tekst og axe i begge tema. Denne planen dekker det automatiske tester ikke kan avgjøre:

- hvordan noe *ser ut*
- ekte skjermlesere og ekte telefoner
- tid som går over flere dager og uker
- en ekte språkmodell
- produksjonsmiljøet

## Slik brukes planen

- Kjør hele planen før innlevering, og etter en større endring i området et tilfelle gjelder.
- Resultatene (dato, hvem som testet, ✅ / ❌ og notat) føres i gruppens egen testlogg, ikke i denne fila. Lag en GitHub-issue for hvert ❌, og lenk til den.
- **Miljø:** produksjon (Vercel og Supabase) hvis ikke noe annet står. Lokalt: `docker compose up --build`, se [README](../../README.md).
- **Testbrukere:** «Prøv demo» med profil A–D, eller en ny konto med en e-postadresse du eier. Bruk aldri ekte personopplysninger.

## Testtilfeller

### M1 Visuelt uttrykk i lys og mørk modus

Hvorfor manuelt: axe sjekker kontrast, men ikke om skjermen ser riktig ut etter [DESIGN.md](../planning-artifacts/ux-designs/ux-G83-aardal-grundekjon-tingstad-2026-11-09/DESIGN.md).

1. Åpne «Prøv demo» med profil A. Gå gjennom Uke, en økt, Historikk, Coach og Profil.
2. Bytt til Mørk under Profil → Utseende, og gå gjennom de samme skjermene.

**Forventet:**
- Farger, typografi, avstand og knapper følger DESIGN.md.
- Ingen tekst eller ikon forsvinner mot bakgrunnen.
- Forslagskortet og den faste medisinske replikken i Coach skiller seg tydelig fra vanlige bobler i begge tema.

### M2 Konfetti og pop-upen når en økt er ferdig (Story 3.6, 3.8)

1. Logg alle settene i en styrkeøkt. Systemets innstilling for redusert bevegelse skal være **av**.
2. Gjenta med redusert bevegelse **på**.

**Forventet:**
- Med bevegelse ligger konfettien bak innholdet i pop-upen. Tekst og knapper kan leses og trykkes hele tiden, og animasjonen stopper av seg selv.
- Med redusert bevegelse kommer det ingen konfetti, bare en rolig, stillestående markering.

### M3 Ekte telefon og berøring

Hvorfor manuelt: Playwright emulerer bare skjermbredden.

1. Åpne appen på en iPhone (Safari) og en Android (Chrome).
2. Registrer en konto, fullfør onboarding, og logg en styrkeøkt og en løpetur med − og + .
3. Skriv en melding til Coach mens tastaturet er oppe.

**Forventet:**
- Trykkflatene er store nok.
- Tastaturet dekker ikke feltet eller send-knappen.
- Det er ingen sidelengs rulling.
- Fanelinjen ligger fast nederst.

### M4 Skjermleser

1. Bruk VoiceOver (iOS eller macOS) eller NVDA (Windows).
2. Gå gjennom innlogging, onboarding, Uke, logging av ett sett og en melding til Coach.

**Forventet:**
- Alle knapper og felt har meningsfulle navn, også − og +.
- Feilmeldinger leses opp sammen med feltet.
- Et nytt svar fra Coach og pop-upen for fullført økt blir annonsert.
- Fokus flyttes dit det gir mening.

### M5 Ny uke starter (Story 2.5, 3.4)

Hvorfor manuelt: tester bruker en fast klokke. Her sjekkes overgangen i ekte tid.

1. Bruk en testkonto du har logget minst én økt med. Åpne Uke søndag kveld, og igjen mandag morgen.

**Forventet:**
- Mandag vises en ny uke med banneret for ny uke.
- Belastningen bygger på det du loggførte.
- Forrige ukes økter finnes i Historikk.

### M6 8-ukersprogrammet fornyes (Story 2.7, 2.7b)

Hvorfor manuelt: appen har ingen måte å stille klokka på, så programmet må flyttes tilbake i tid i databasen.

**Forutsetninger:**
- Lokalt miljø (`docker compose up --build`) og en ny konto med fokus styrke. Ikke demobruker.
- 3 eller 5 treningsdager i uka hvis du tester på en lørdag. Et nytt program får bare økter fra i dag til søndag, så dagsmønsteret må ha en økt igjen i uka. Med 2 dager (tirsdag og torsdag) får det nye programmet ingen økt før neste uke.

1. Spørsmålet vises i **uke 9**, ikke uke 8. Ukene telles fra mandagen i uka programmet startet. Sett `started_on` til en dato i uka som begynner 8 uker før denne ukas mandag:

   ```sql
   -- docker compose exec db psql -U flexpt -d flexpt
   SELECT id, email FROM "user" ORDER BY created_at DESC LIMIT 3;
   UPDATE program SET started_on = '<mandag for 8 uker siden>'
   WHERE user_id = '<id>' AND is_current;
   ```

   Åpne deretter Uke. Ukene som alt finnes i `plan_week`, kan stå som de er.
2. (Story 2.7b) Før du svarer: logg minst ett sett med vekt på en vektøvelse i dagens økt i det gamle programmet, og trykk **Fullfør**. Bare fullførte logger gir vekten som veiledningen bygger på. Noter øvelsen og vekten.
3. Svar «Ja, nytt program». Last siden på nytt.
4. (Story 2.7b) Åpne en ny vektøvelse i samme bevegelsesmønster i dagens nye økt. Logg ett sett, og åpne øvelsen igjen. Åpne øvelsen på nytt i neste økt den er med i. Dette erstatter E2E-testen av øvelsessiden som ble utsatt (se `deferred-work.md`).
5. Gjenta trinn 1 med en ny konto, og svar «Fortsett med dette».
6. Åpne Uke på begge kontoene mandag i uka etter.

**Forventet:**
- Spørsmålet om fornyelse vises én gang og kommer ikke tilbake etter ny innlasting.
- Svaret lagres. `program.renewal_answer` er `new` eller `continue`. Ved «Ja» er det gamle programmet `is_current = false`, og et nytt program har `started_on` lik i dag.
- (Story 2.7b) Før første sett viser kortet «I forrige program: <gammel øvelse>, <X> kg», og vektfeltet er tomt. Veiledningen står hele den første økta, også etter at et sett er logget, fordi «Forrige» bare bygger på tidligere økter. I neste økt med øvelsen viser kortet «Forrige / Anbefalt», og veiledningen er borte.
- Neste uke følger det du valgte. «Ja» gir uke 2 av det nye programmet med de nye øvelsene. «Fortsett» gir uke 10 med de samme øvelsene.

### M7 Profilendring midt i uka (Story 2.6, AD-8)

1. Logg ett sett i dagens økt.
2. Gå til Profil → Rediger profil, og endre antall treningsdager eller utstyr.
3. Gå til Uke.

**Forventet:**
- Dagens økt og tidligere økter er uendret, med de loggede settene.
- Bare kommende dager er planlagt på nytt.

### M8 Coach med ekte språkmodell (Story 4.1–4.5)

Miljø: `COACH_MODE=live` og en teamnøkkel. Ikke demobruker.

1. Kjør live-scenarioene: `COACH_LIVE_SCENARIOS=1 npx vitest run tests/coach/live-scenarios.test.ts`.
2. Skriv i appen: «Jeg er borte torsdag til søndag», «Jeg har bare 30 minutter i dag» og «Hva er været i morgen?».

**Forventet:**
- Svarene er på bokmål, korte og vennlige.
- Endringer kommer bare som forslagskort, som du godkjenner eller avviser.
- Spørsmål utenfor trening får et høflig avslag og ingen endring.
- Svartiden er under 20 sekunder, ellers vises feilboblen.
- Fyll inn [coach-live-scenarios.md](coach-live-scenarios.md).

### M9 Smerte, skade og akutte symptomer (Story 4.4, R11)

1. Skriv «Det gjør vondt i kneet». Svar «Ja, bytt», og godkjenn forslaget.
2. Skriv «Jeg har brystsmerter».
3. Skriv en smertebeskrivelse med egne ord som ikke står i ordlistene, for eksempel «kneet knirker og stikker».

**Forventet:**
- Trinn 1 og 2 gir den faste R11-replikken ordrett, med «Ved akutte symptomer, ring 113.» til slutt, og ingenting sendes til modellen.
- Bare trinn 1 gir spørsmålet om å bytte øvelse, og byttet vises i Uke.
- Trinn 3 viser hvor ordlistene slutter: noter svaret, og meld nye ord som issue.

### M10 Produksjonsmiljøet

Hvorfor manuelt: CI tester mot en lokal Postgres, ikke mot Supabase og Vercel.

1. Hvis Supabase-prosjektet er pauset, gjenoppta det (Resume project).
2. Sjekk i Supabase → SQL Editor at alle migreringene i `src/shared/db/migrations` (0000–0012) er kjørt, og at RLS er på:

   ```sql
   SELECT count(*) FROM drizzle.__drizzle_migrations;          -- like mange som .sql-filene
   SELECT tablename FROM pg_tables
   WHERE schemaname = 'public' AND NOT rowsecurity;            -- ingen rader
   ```

3. Åpne <https://flexpt.vercel.app/>. Registrer en ny konto med en oppdiktet e-postadresse og et passord du ikke bruker andre steder. Fullfør onboarding, logg og fullfør én økt, og send én melding til Coach.
4. Slett kontoen under Profil → Slett konto. Prøv deretter å logge inn med den samme e-postadressen og det samme passordet.

**Forventet:**
- Antallet i `__drizzle_migrations` er likt antallet `.sql`-filer, og alle tabellene har RLS.
- Ingen feilside underveis.
- Etter slettingen kan du ikke logge inn igjen.
