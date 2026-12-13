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
