# CI-feil og filnavn for manuell test

## 2026-12-12 kl. 19:20 — Knut Aardal

### Oppgave
Vurdere måloppnåelse mot sensorveiledningen del 1 (forutsatt at manuelle tester er bestått og skjermbilder lastet opp, og at koden ikke kunne startes før uke 48). Deretter rette den røde CI-en på `main` og gi filene i `tests/manual-testing/` navn uten mellomrom og parenteser.

### Prompts
> Anta at de manuelle testene er ferdig gjennomført og bestått, og tilhørende skjermbilder er lastet opp. Hvordan vurderer du måloppnåelse av kriteriene i sensorveiledningen baser på det vi har laget så langt? Vi har fulgt foreleser sitt tempo i utarbeidelsen og kunne derfor ikke ha startet å generere koden for de fire epicsene før i uke 48

> rett CI-feilen og gi filene nye navn på en egen branch

### Plan
- Les sensorveiledningen og sporbarhetsfila, se på commitfordeling per uke, PR-er, issues, CI-historikk og README.
- Anslå karakter per kriterium og vektet skår; list tiltak før innlevering.
- Ny branch fra `origin/main`, `git mv` av filene, oppdater filnavn i testskjemaet, kjør Prettier, sjekk `format:check` og `lint`, push og åpne PR.

### Resultat
- Vurdering (i chat): samlet B nær A (vektet ca. 4,4–4,7); kriterium 1 avgjør A eller B. Commitfordeling: 528 av 717 commits i uke 48–49, planlegging fra uke 37. Bare ett GitHub-issue, ingen formelle PR-reviews, 111 åpne punkter i `.logs/*/issues.md`.
- CI var rød på `main` etter PR #112 og #113: `npm run format:check` feilet på `tests/manual-testing/Manuell test – testskjema.md`.
- Branch `chore/manual-test-file-names`, PR [#114](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/114):
  - Commit 1: `Manuell test – testskjema.md` → `testskjema.md`, `manuell-test-M1.01 (light).png` → `manuell-test-m1-01-light.png` osv. (19 bilder); filnavnene i testskjemaet oppdatert.
  - Commit 2: Prettier-formatering av testskjemaet (bare tabellskillelinjer og `*` → `_` for kursiv, kontrollert med word-diff).
  - `npm run format:check` og `npm run lint` grønne lokalt.
- Eldre sesjonslogger med gamle filnavn er bevisst ikke endret.

### Åpne punkter
- Gå gjennom de åpne punktene i `.logs/*/issues.md` (111 totalt i gruppen): lukk det som er gjort, flytt resten til `deferred-work.md` eller GitHub-issues før innlevering.
- Oppdater statusene i `sensorveiledning-sporbarhet.md` fra 🟨 til ✅ der kravet er oppfylt, og fjern utdaterte notater.
