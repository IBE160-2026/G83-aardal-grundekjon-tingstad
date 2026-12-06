# Demo-coachen forstår flere formuleringer (Story 4.5 del 2)

## 2026-12-06 kl. 21:31 — Emilie Tingstad

### Oppgave
Økten startet med drift av den publiserte appen: Supabase-passordet var byttet, demoen virket ikke, og appen var treg. Deretter ble demo-coachen gjort bedre, fordi den nesten aldri svarte i demo: flere formuleringer, dager i «borte»-meldinger (også «helga»), «på reise» som gir hjemmeøvelser, og et standardsvar med eksempler.

### Prompts
> Hei, jeg måtte bytte passord på supabase. Hvilke environmental variables i vercel må jeg oppdatere og med hvilke datafelt fra supabase?

> Skal jeg fjerne [] disse før og etter passordet?

> Da er det oppdatert. Det fungerer ikke å bruke demoversjonen av appen. Når man trykker på en av brukerne skjer det ingenting, men det kommer heller ikke opp i Vercel under logs at man har prøvd og feilet, så jeg har ikke en feilkode der.

> Har deployet på nytt. Database-url har transaction pooler. Ser ingenting om at Supabase er på pause, da regner jeg med at resten av appen ikke ville fungert heller. Demo versjonen krever ingen passord så burde ikke være det.

> Aha, fant ut at demobrukerne fungerer men man må vente rundt 1 min før man faktisk får komme seg inn på dem. Er det noe grunn til at det skal ta så lang tid og kan vi forbedre det?

> Supabase er i eu-central-1, lag punkt 2 også. Tenker det hjelper litt slik at man ikke blir så utålmodig og tror det ikke fungerer. Nå ser jeg at historikken går flere uker bak i tid. Er det nødvendig? Kan den f.eks. bare inkludere 1 uke med historikk f.eks., max 5 økter?

> [svar i spørsmålsdialogen om hvilken uke demohistorikken skal logge: «Tenker at max to uker er greit, altså forrige uke og inneværende uke. Appen bruker bare noen sekunder på å laste seg inn nå, så det går fint.»]

> Du trenger ikke å lage den pop-upen med at demoen er på vei, nå som det går såpass raskt. Men jeg synes appen generelt er litt treg. Er det noe vi kan gjøre med det?

> Punkt 1 er allerede gjort. Det hjalp en del men fortsatt litt tregheter. Men det er overlevbart da. Videre kan vi se på coachen i demoversjonen. Kan vi koble til API-en vår i demoversjonen også, og få en AI til å være coach eller må vi lage forhåndslagde svar her? Er den føringen fra sensorveiledningen eller noen tilbakemeldinger?

> Men hva mener med at sensor skal få appen til å kjøre ved å følge readme? Hun vil vel få den til å fungere selv om vi har inn KIen her i coachen?

> Okei, da bør vi nok lage demosvar ja. Burde vi legge inn disse som en MD fil?

> Min opplevelse nå er at coachen i demo nesten aldri har et svar, så sensor vil bare få opp svar om hun følger veldig nøyaktig det i readme, og jeg føler det trekker ned litt funksjonaliteten når det er så få ting man kan sende inn. Noen avklaringsspørsmål jeg har:
>
> På den med tom for energi, må brukeren skrive det nøyaktig eller funker den også om brukeren sier de er sliten i dag?
>
> På den med torsdag til søndag, funker den også dersom man sier at man skal borte i helga?

> Ja, sett i gang med alle tre punktene. På den med hjemme så vil jeg også at man kan si at man er på reise og ikke har tilgang til treningssenter. Da kan f.eks. coachen spørre hvilke dager dette gjelder, også kan brukeren svare også fikser coachen da hjemmeøvelser de dagene. De nye scenarionene var også fine.

> Okei, la oss gjøre det litt enklere å heller la bytt til hjemmeøvelser være for hele uka. Det går fint.

### Plan
- Drift: forklarte hvilke Vercel-variabler som inneholder databasepassordet (`DATABASE_URL`, eventuelt `DATABASE_DIRECT_URL`), og fant årsaken til treg demo og treg app (mange spørringer etter hverandre, og Vercel i `iad1` mot Supabase i `eu-central-1`). Emilie flyttet Vercel-funksjonene til `fra1`.
- Demo-coachen: BMAD `bmad-build` med spec [spec-4-5b-demo-coach-understands-more.md](../../.docs/implementation-artifacts/spec-4-5b-demo-coach-understands-more.md).
- **KI-forslag avvist, rettet eller presisert (kriterium 1):**
  - Ventemelding («Lager demoen …») ved demostart: foreslått og påbegynt av KI, **avvist** av Emilie fordi demoen ble rask etter PR #102. Branchen ble slettet.
  - Forslag om å kutte demohistorikken til én uke/fem økter: Emilie **valgte** å beholde to uker.
  - KI anbefalte å beholde innspilte svar for demobrukere (kostnad og misbruk med ekte KI i demo); Emilie sluttet seg til det etter at KI forklarte at sensor kjører appen lokalt uten API-nøkkel.
  - KI-spec-en hadde hjemmeøvelser bare enkelte dager (ny `days` på `swap_to_bodyweight` i planmotoren) og et oppfølgingsspørsmål som husker forrige melding. Emilie **forenklet**: hjemmeøvelser for hele uka, ingen motorendring. KI fjernet da også oppfølgingsspørsmålet.
  - KI-gjennomgangen rettet tre egne feil: live-sjekken sammenlignet med tomme opptak, `har bare` + `min` traff eiendomsordet «min», og `slapp` traff «slappe av».

### Resultat
- Branch `feat/story-4.5-demo-coach-flere-formuleringer`, tre commits: `4910676` (opptak, demo-leverandør og tester), `7424cde` (live-sjekken sammenligner med demo-svaret), `4b66922` (README, sporbarhet, spec, deferred-work).
- `data/coach-demo/`: nytt `away.json` (erstatter D-away, leser ukedager, spenn og «helga» fra meldingen, ber om dager når de mangler), nytt `travel.json` (på reise → kroppsvekt hele uka), flere nøkkelord i energi, tid og hjemme. Standardsvaret foreslår fire meldinger, og en test sjekker at hver av dem treffer.
- Verifisert lokalt: lint, typesjekk, format og `next build` grønne. Vitest mot compose-databasen: 662 bestått, 1 feilet (`logSets`, ikke berørt av denne endringen), 1 hoppet over (live). Playwright er ikke kjørt lokalt; CI kjører den.
- Ikke pushet, ingen PR ennå.

### Åpne punkter
- Integrasjonstesten «logSets stores nothing when one set is wrong» feiler lokalt (fra PR #102, ført i `deferred-work.md`); si fra til den som laget PR #102 og sjekk CI.
- Sjekk at Playwright-testen for coachen (`tests/e2e/coach.spec.ts`) er grønn i CI på PR-en.

## 2026-12-06 kl. 21:58 — Emilie Tingstad

### Oppgave
Forklare hvorfor `DATABASE_URL` «manglet» i testkjøringen, lage en lokal `.env`, og rette den feilende `logSets`-testen før PR-en for demo-coachen.

### Prompts
> Hei, jeg så dette i prosessen mens du jobbet nå: "Integrasjonstestene ble hoppet over fordi DATABASE_URL mangler. Den lokale databasen kjører, så jeg kjører dem mot den.". Hva menes med at den mangler?

> Burde jeg få fikset den .env filen da?

> Ja, opprett fila for meg

> Okei, hva bør jeg gjøre for å fikse logsets? Er det greit å fikse det med engang før vi ordner ny PR?

### Plan
- `.env` laget fra `.env.example` med tilfeldig `BETTER_AUTH_SECRET` (git-ignorert, ikke committet).
- `gh pr checks 102` viste at CI-jobben med integrasjonstestene var rød på PR #102 før merge, så `main` er rød.
- Retting i egen branch fra `main` (én branch per story): `fix/story-3.5-logsets-rollback`.

### Resultat
- `.env` finnes lokalt; `npm test` kjører nå integrasjonstestene uten ekstra oppsett.
- `logSets` (`src/features/logging/log.ts`) lagret `session_log` og returnerte så en feil inne i transaksjonen, uten rollback. En avvisning kaster nå en intern `Rejected`-feil som ruller tilbake transaksjonen og blir til feilresultatet utenfor. Commit `3f8cfc7` på `fix/story-3.5-logsets-rollback`. Lint, format, typesjekk og hele Vitest (621 bestått, integrasjon inkludert) grønne.
- Ikke pushet, ingen PR ennå.

### Åpne punkter
- `logSet` (ett sett) har samme mønster og kan etterlate en tom `session_log` ved avvisning; vurder samme retting.

## 2026-12-06 kl. 22:05 — Emilie Tingstad

### Oppgave
Pushe begge branchene og opprette PR-ene.

### Prompts
> Ja, push og opprett begge PR-ene

### Plan
- Push `fix/story-3.5-logsets-rollback` og `feat/story-4.5-demo-coach-flere-formuleringer`, én PR for hver.

### Resultat
- PR #103 «Story 3.5: roll back logSets when the sets are rejected» (skal merges først, gjør `main` grønn).
- PR #104 «Story 4.5: the demo coach understands more phrasings» (kjør CI på nytt etter at #103 er merget).

### Åpne punkter
- Merge #103 før #104, og kjør CI på nytt på #104 etterpå.

## 2026-12-06 kl. 22:40 — Emilie Tingstad

### Oppgave
Få CI grønn på #104, og kjøre migrering `0012_enable_rls` mot Supabase.

### Prompts
> Den er godm jeg sier ifra. Er det noen andre kjente feil vi burde fikse nå før vi gjør den manuelle testingen?

> På #104 ble denne rød: "CI / Lint, types, format, unit and integration tests (pull_request)"

> Si fra når CI er grønn

> Hvordan kjører jeg migreringen mot Supabase?

> Fikk denne erroren, kan jeg override den? [git: lokale endringer i promptlogg.md hindrer bytte av branch]

> Skal jeg sende alle tre linjene med en gang eller en om gangen?

> Fikk opp dette etter npm kommandoen og det er en X ved den. [drizzle-kit stoppet etter «Using 'postgres' driver»]

> TypeError: postgres is not a function

> Kobler til db.[prosjekt-ID fjernet].supabase.co:5432 som postgres ...
> FEIL: ENOTFOUND getaddrinfo ENOTFOUND db.[prosjekt-ID fjernet].supabase.co

> Da tror jeg alt gikk bra. Det var ingen problemer.

### Plan
- Gikk gjennom åpne punkter og deferred-work for hele gruppa; anbefalte å merge #103/#104 og kjøre 0012 før manuell testing, og å vente med de sjeldne feilene.
- CI på #104 kjørte før #103 var merget; `main` ble merget inn i branchen (`7789d33`) i stedet for re-run, siden re-run tester den gamle merge-commiten.
- Migreringen: `promptlogg.md` ble stashet og satt tilbake (ikke overstyrt), så hooken sine prompts ikke gikk tapt.
- **KI-feil rettet:** testskriptet fra KI (`test-db.cjs`) brukte `require("postgres")` feil (`postgres is not a function`); rettet til `loaded.default ?? loaded`.

### Resultat
- CI grønn i alle fem jobbene på #104; #103 og #104 er merget.
- `npm run db:migrate` feilet først i det stille fordi URL-en var Direct connection (bare IPv6, `ENOTFOUND`). Med Session pooler-URL-en (port 5432) gikk migreringen uten feil, ifølge Emilie.

### Åpne punkter
- Kontroller i SQL Editor at alle tabellene har `tableowner = postgres` og `rowsecurity = true`, og at innlogging og demo virker på flexpt.vercel.app.
