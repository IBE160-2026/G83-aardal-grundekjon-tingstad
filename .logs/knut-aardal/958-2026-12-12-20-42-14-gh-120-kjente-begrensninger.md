# GH-120: kjente begrensninger, R14 og lengste løpetur

## 2026-12-12 kl. 20:42 — Knut Aardal

### Oppgave
Kode de resterende møtepunktene 1, 3 og 4 fra [gruppemote-beslutninger](961-2026-12-12-20-18-19-gruppemote-beslutninger.md), etter at punkt 2 ble GH-118.

### Prompts
> ja [på spørsmålet om å begynne på lengste løpetur når #119 er flettet]

> [valgte: «Kjent begrensning i v1» på spørsmålet om hvordan lengste løpetur skal løses]

### Plan
- Lese `generateNextWeek`, `progressRuns`, `replanWeek` og `changesLongestRun` for å finne hvordan punkt 1 kan kodes.
- Etter valget: én docs-PR (GH-120) for punkt 1, 3 og 4, pluss Epic 1-retrotiltak 3.

### Resultat
- **Punkt 1 ble endret etter møtet (kriterium 1).** På møtet anbefalte Claude «bruk ny profilverdi», og gruppa valgte det. Da koden skulle skrives, viste det seg at motoren ikke kan se at lengste løpetur ble senket: profilen har bare ett felles `updatedAt`, og vanlig progresjon gjør den lange turen lengre enn profilverdien, så en sammenligning ville nullstilt alle med fremgang. Claude la fram tre alternativer (ny kolonne og migrering 0013, en heuristikk, eller kjent begrensning) og anbefalte migreringen. Knut valgte kjent begrensning, fordi migreringen måtte kjøres i Supabase rett før innlevering.
- GitHub-issue #120, branch `docs/gh-120-known-limitations`:
  - `a887d30`: README «Kjente begrensninger» (ingen grense for forsøk, coachmeldinger over dagsgrensen lagres, felles rotårsak, senket lengste løpetur sent i uka). `deferred-work.md` har fått beslutningslinjer for de fire, og CI- og `BETTER_AUTH_URL`-oppføringene er merket løst. Møtereferatet har en merknad om at punkt 1 ble endret.
  - `968ec58`: spec 3.3 og Story 3.3 i `epics.md` sier nå at en løpetur fullført ved midnatt også når løpemålet (`recordGoalFromLogs`). Den manuelle publiseringsoppgaven i spec 1.6 er krysset av.
- Lukket i `issues.md`: kjente begrensninger i README, lengste løpetur (epic-2-retro tiltak 1), spec 3.3 (epic-3-retro tiltak 3) og CI-oppføringen (epic-1-retro tiltak 3).

### Åpne punkter
Ingen nye.
