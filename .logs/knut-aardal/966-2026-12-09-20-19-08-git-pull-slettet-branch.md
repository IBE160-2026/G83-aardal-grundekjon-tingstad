# Git pull på slettet branch

## 2026-12-09 kl. 20:19 — Knut Aardal

### Oppgave
Hente siste endringer. `git pull` feilet fordi fjernbranchen `docs/sporbarhet-status-update` var slettet etter merge, så de lokale logg-commitene måtte flyttes til en ny branch mot `main`.

### Prompts
> git pull

> ja, gjør det [på forslaget om å bytte til main og flytte logg-commitene til en ny branch med egen PR]

### Plan
- Stashe `promptlogg.md`, lage `docs/logg-sensorveiledning-manual-test` fra HEAD og rebase den på `origin/main`.
- Hente stashen tilbake, committe promptloggen, pushe og åpne PR.
- Sette lokal `main` til `origin/main`.

### Resultat
- Rebasen hoppet over `c2092f3` (Logg: sensorveiledning-vurdering) fordi den allerede lå på `main`. `Logg: manual-test-m1-screenshots` ble til `426f79d`.
- Committet `promptlogg.md` (Logg: promptlogg), pushet branchen og åpnet PR #106: https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/106
- Lokal `main` peker nå på `origin/main` (`4b7f67d`).
- `tests/manual-testing/` (16 skjermbilder fra manuell test M1–M3) er fortsatt ikke lagt til i git og ble ikke tatt med.

### Åpne punkter
Ingen.
