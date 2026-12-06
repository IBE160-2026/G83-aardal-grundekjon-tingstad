# Manuell testplan

**Sist oppdatert:** 2026-11-29 · **Gjelder:** FlexPT v1 (Epic 1–4)

Det meste testes automatisk. Vitest tester motoren, coachen og integrasjonen mot Postgres, og Playwright tester skjermflyt, tastatur, 320 px, 200 % tekst og axe i begge tema. Denne planen dekker det automatiske tester ikke kan avgjøre:

- hvordan noe *ser ut*
- ekte skjermlesere og ekte telefoner
- tid som går over flere dager og uker
- en ekte språkmodell
- produksjonsmiljøet

## Slik brukes planen

- Kjør hele planen før innlevering, og etter en større endring i området et tilfelle gjelder.
- Skriv dato, hvem som testet, resultat (✅ / ❌) og eventuelt notat i resultattabellen nederst. Lag en GitHub-issue for hvert ❌, og lenk til den.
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

1. I et lokalt miljø setter du startdatoen for programmet til nesten 8 uker tilbake i databasen. Åpne deretter Uke.
2. (Story 2.7b) Log at least one weighted exercise in the old program first. Answer «Ja, nytt program», open a new weighted exercise in the same movement pattern, log one set, and open it again. This replaces the end-to-end test of the exercise page that was deferred (see `deferred-work.md`).

**Forventet:**
- Spørsmålet om fornyelse vises én gang.
- Svaret lagres.
- Neste uke følger det du valgte.
- (Story 2.7b) Before the first set, the card shows «I forrige program: <old exercise>, <X> kg» and the weight field is empty. After the first set is logged, the card shows «Forrige / Anbefalt» and the guidance is gone.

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
- Trinn 1 og 2 gir den faste R11-replikken ordrett, og ingenting sendes til modellen.
- Bare trinn 1 gir spørsmålet om å bytte øvelse, og byttet vises i Uke.
- Trinn 3 viser hvor ordlistene slutter: noter svaret, og meld nye ord som issue.

### M10 Produksjonsmiljøet

1. Sjekk at migrering 0001–0010 er kjørt mot Supabase. Tabellene `coach_message`, `change_proposal` og `plan_day_exclusion` skal finnes.
2. Registrer en ny konto i produksjon, fullfør onboarding, logg én økt, send én melding til Coach, og slett kontoen.

**Forventet:**
- Ingen feilside.
- Etter slettingen kan du ikke logge inn igjen.

## Resultater

| Dato | Testet av | Tilfelle | Resultat | Notat / issue |
| --- | --- | --- | --- | --- |
| | | | | |
