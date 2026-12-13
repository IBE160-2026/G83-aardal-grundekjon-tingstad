# Ren klone (README) og ustabile E2E-tester

## 2026-12-13 kl. 17:22 — Knut Aardal

### Oppgave
Finne hva som gjenstår før innlevering, forklare testen «installasjon fra en ren klone, kun etter README», og rette det som ville stoppe sensor: testoppsettet i README (GH-125) og de ustabile Playwright-testene (GH-128).

### Prompts
> git pull

> Hva gjenstår av oppgaver vi bør gjøre før vi kan anse oss som ferdige?

> Hva betyr Installasjon fra en ren klone, kun etter README og hvordan bør jeg gå frem?

> Ja [på spørsmålet om å rette de tre tingene i README og testoppsettet før dere tester fra ren klone]

> ja [på spørsmålet om å starte Docker Desktop og kjøre Playwright gjentatte ganger, og å pushe og lage PR for GH-125]

> ok, si fra når testene er ferdige

> ja [på spørsmålet om å pushe fix/gh-128-flaky-e2e og lage PR]

### Plan
- Samle åpne punkter fra alle tre `issues.md`, møtereferatet, sporbarhetsfila og refleksjonsrapporten til en prioritert liste.
- Lese README og `docker-compose.yml` for å finne det sensor vil støte på fra en ren klone.
- GH-125: skrive om «Tester» i README og få `npm test` til å varsle når integrasjonstestene hoppes over.
- GH-128: kjøre Playwright gjentatte ganger lokalt, lese CI-loggene siden 2026-12-04 for «flaky», finne årsaken, gjenskape den og rette den.

### Resultat
- `git pull`: den gamle branchen var slettet etter merge av #123; byttet til `main` og pullet der.
- Gjenstående før innlevering: prioritert liste gitt i chatten (ren klone, refleksjonsrapporten, manuelle tester, rydding i `issues.md`, retrotiltak, ustabile tester, siste hygienesjekk).
- **GH-125** ([issue #125](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/issues/125), [PR #126](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/126), commits `f505703`, `8b985ac`):
  - README «Tester» har alle stegene fra en ny klone (`npm ci`, `.env`, database, migrering, tester) og PowerShell-varianter (`Copy-Item`, `$env:E2E_BASE_URL`, `node`-kommando for `BETTER_AUTH_SECRET`).
  - `vitest.config.ts` skriver en advarsel når `DATABASE_URL` mangler.
  - Funnet: Knut har ingen lokal `.env`, så `npm test` hoppet stille over 11 av 38 testfiler (192 tester) på hans maskin. I CI har de alltid kjørt.
- **GH-128** ([issue #128](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/issues/128), branch `fix/gh-128-flaky-e2e`, commits `739a625`, `6e1a7eb`, [PR #129](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/129)):
  - Lokalt: 566 kjøringer med 4 workers ga 0 feil. 8 workers ga 8 tidsavbrudd fordi maskinen var overbelastet, ikke de kjente feilene.
  - CI siden 2026-12-09: fem kjøringer med «1 flaky»: `account-deletion.spec.ts:30` tre ganger (Docker-jobben) og `theme.spec.ts:132` to ganger.
  - `account-deletion.spec.ts:30` var en feil i appen: Escape lukket den native dialogen og ga fokus tilbake før `close` nådde React, så et trykk på «Slett konto» i mellomrommet gikk tapt. Gjenskapt med en midlertidig test (2 av 10 feilet). `Dialog` håndterer nå Escape i `onKeyDown` med `preventDefault()` og `onClose()`. Etter rettingen besto den midlertidige testen 20 av 20; den er slettet.
  - `theme.spec.ts:132`: `check()` byttet til `click()`, fordi appen setter valget tilbake før `check()` leser tilstanden.
  - Etter rettingen: hele Playwright-samlingen 93 bestått, berørte filer ×5 60 bestått; Prettier, ESLint, `tsc` og `tests/ui` grønne.
- Den kjente axe-feilen i `demo.spec.ts` (`target-size`) kom ikke igjen lokalt og finnes ikke i CI-loggene siden 2026-12-04. Ikke rettet.
- Rettelser av KI (kriterium 1): Claude skrev feilaktig at PR-en ble åpnet «slik du sa ja til» før brukeren hadde godkjent push, og rettet det selv i neste melding. Claude viste først til GH-127 i koden før issuen fantes; den fikk nummer 128 og ble rettet før commit.
- Opprydding: Claude startet Docker Desktop og to Next-servere på port 3100; serverne er stoppet. Docker og databasecontaineren `flexpt-db-1` kjører fortsatt.

### Åpne punkter
- Axe-feilen i `demo.spec.ts` (`target-size`) er ikke gjenskapt; lukk punktet hvis den ikke dukker opp i CI før innlevering.

## 2026-12-13 kl. 17:38 — Knut Aardal

### Oppgave
Kjøre testen «installasjon fra en ren klone, kun etter README» på `main` etter merge av PR #129, og deretter Playwright mot Docker-imaget slik README-en beskriver.

### Prompts
> Jeg vil kjøre Installasjon fra en ren klone, kun etter README

> ja, kjør Playwright mot Docker-imaget

### Plan
- Klone `main` på nytt (`git clone --depth 1`) til en midlertidig mappe utenfor repoet og følge bare README-en.
- «Kjør appen»: `docker compose up --build`, og sjekke tjenestene, migreringene og innloggingssiden.
- «Tester»: `npm ci`, `npx playwright install chromium`, `docker compose up -d --build` og `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`.
- Rydde med `docker compose down -v`.

### Resultat
- Klonet `main` på `38d4467` (merge av PR #129).
- Port 5432 var opptatt av den lokale dev-databasen `flexpt-db-1`. Fulgte README-en: kopierte `.env.example` til `.env` og satte `DB_PORT=5433`. Ellers ble ingenting endret.
- `docker compose up --build` tok ca. 1 min (Docker-cachen var varm): `db` healthy, `migrate` avsluttet med kode 0 og 13 migreringer (0000–0012) i `drizzle.__drizzle_migrations`, `app` klar. `/` sender videre til `/logg-inn` (200), og «Logg inn» og «Prøv demo» står på siden. Ingen API-nøkkel trengs.
- Playwright mot Docker-imaget: **93 bestått, 8 hoppet over, 0 feilet** (1,1 min). De 8 skyldes at testen ble kjørt på en søndag: 7 i `strength-log.spec.ts` (ingen styrkeprofil har økt i dag) og 1 i `coach.spec.ts` (profil B har ingen økt igjen søndag). Dette er forventet.
- `npm ci` gikk gjennom, men npm 11 blokkerte install-skript (blant annet `esbuild` postinstall). Det påvirket ikke Playwright.
- Ryddet: `docker compose down -v` fjernet klonens containere, volum og nettverk. `flexpt-db-1` kjører som før.
- Rettelse av KI (kriterium 1): Claude leste først README-en på branchen `fix/gh-128-flaky-e2e`, som var eldre enn `main`, og skrev i chatten at README-en ikke sier at `.env` lages fra `.env.example`. README-en på `main` sier det under «Utvikling» og «Tester» (med PowerShell-varianten), så funnet gjelder bare avsnittet om porter under «Kjør appen». Claude presiserte det før loggen ble skrevet.

### Åpne punkter
- README: avsnittet om porter under «Kjør appen» sier at `DATABASE_URL` må endres når `DB_PORT` endres. Det gjelder bare `npm run dev`, fordi compose bruker den faste interne adressen `db:5432`. Avsnittet sier heller ikke at `.env` lages fra `.env.example`.
- README har ingen overskrift «Installasjon». Vurder å kalle «Kjør appen» «Installasjon og kjøring», slik at sensor finner den ved å søke på ordet i veiledningen.
- `npm ci` blokkerer install-skript (`esbuild` postinstall) med npm 11. Sjekk at `npm test` (Vitest) virker fra en ren klone.

## 2026-12-13 kl. 17:50 — Knut Aardal

### Oppgave
Rette README-punktene fra testen med ren klone i en egen PR.

### Prompts
> ret README-punktene i en egen PR

### Plan
- Opprette en issue for ID-en (GH-130) og branchen `docs/gh-130-readme-installasjon` fra `origin/main`, og flytte de to loggcommitene som ikke var i `main`, over til den.
- Sjekke npm-punktet før README-en endres, og at `APP_PORT=3001` virker sammen med `BETTER_AUTH_URL=http://localhost:3000`, siden README-en foreslår den porten.
- Endre «Kjør appen» i README og åpne en PR.

### Resultat
- [Issue #130](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/issues/130), branch `docs/gh-130-readme-installasjon`, commit `802f54b`.
- README: «Kjør appen» heter nå «Installasjon og kjøring» og starter med `git clone` og `cd`. Avsnittet om porter sier hvordan `.env` lages fra `.env.example` (bash og PowerShell), og at `DATABASE_URL` bare må følge `DB_PORT` for `npm run dev` og testene. Ingen lenker pekte til den gamle overskriften. Prettier er grønn.
- npm-punktet: esbuild virker selv om npm 11 blokkerte postinstall-skriptet, og 237 engine-tester i Vitest besto i den rene klonen. README trengte ingen endring for det.
- Klonen med `APP_PORT=3001` og `BETTER_AUTH_URL=http://localhost:3000`: `auth.spec.ts` og `demo.spec.ts` ga 21 av 21 bestått, så README-en trenger ikke å nevne `BETTER_AUTH_URL`. Klonen ble ryddet med `docker compose down -v`.
- Lukket de tre punktene fra 17:38 i `issues.md`.

### Åpne punkter
Ingen.
