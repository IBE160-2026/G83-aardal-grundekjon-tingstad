# Vercel-dublett frakoblet

## 2026-11-30 kl. 13:31 — Caroline Grundekjøn

### Oppgave
Sjekke om vi fortsatt får feilmelding fra Vercel på GitHub. Etterpå: fjerne det feilende Vercel-prosjektet, som ligger på Carolines egen konto.

### Plan
- Lese commit-statuser for siste commits på `main` via GitHubs offentlige API (`gh` er ikke installert).
- Åpne prosjektets Git-innstillinger i Vercel i nettleserpanelet. Caroline logget inn selv.
- Koble prosjektet fra repoet i stedet for å slette det, siden det kan angres.

### Resultat
- To Vercel-prosjekter deployet fra repoet: `emilie18/g83-aardal-grundekjon-tingstad` var grønt hver gang, mens `flex-pt1/aardal-grundekjon-tingstad` feilet på alle commits fra `d131b18` til `4f75b4d`.
- Git-tilkoblingen til `IBE160-2026/G83-aardal-grundekjon-tingstad` er fjernet fra `flex-pt1/aardal-grundekjon-tingstad` (Settings → Git → Disconnect → Remove Connection). Prosjektet og innstillingene finnes fortsatt i Vercel.
- Ikke verifisert på GitHub ennå: de gamle commitene beholder det røde krysset, så det vises først ved neste push at bare én Vercel-status kommer.

### Åpne punkter
- Bekreft ved neste push til `main` at bare én Vercel-status (emilie18) dukker opp.
- Avgjør om det frakoblede prosjektet `flex-pt1/aardal-grundekjon-tingstad` skal slettes helt i Vercel.
