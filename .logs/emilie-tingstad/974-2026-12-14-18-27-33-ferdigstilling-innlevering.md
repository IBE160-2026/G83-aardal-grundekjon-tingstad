# Ferdigstilling før innlevering

## 2026-12-14 kl. 18:27 — Emilie Tingstad

### Oppgave
Sjekke om noe mangler før innleveringen, og rette det som kan rettes i dokumentasjonen uten å endre koden.

### Prompts
> Neida, det går bra. Er det da noe vi mangler før vi kan levere?

> Jeg har ordnet punkt 1, fiks punkt 2-4. Vercel er slettet. Vi gjør ingen endringer i koden nå.

### Plan
- Sjekket statusene i `sensorveiledning-sporbarhet.md`, åpne PR-er og issues, gruppemedlemmenes åpne punkter, testskjemaet og refleksjonsrapporten.
- Funn: 33 ✅, 8 🟨 og 1 ⬜ i fila. Tre rader var fortsatt 🟨: kriterium 3 «Manuelle testplaner», kriterium 5 «Lesbar kode» og kriterium 1 «Jevn commit-historikk». Knut hadde fem åpne punkter. Caroline og Emilie hadde ingen.
- Branch `docs/ferdigstilling-innlevering` fra `main` etter at PR #142 var merget.

### KI-forslag vi avviste, rettet eller presiserte
- **Avvist:** KI foreslo å lage to GitHub-issues for dupliseringen som retrospektivene fant (kriterium 5). Emilie bestemte at det ikke skal gjøres endringer i koden nå. Issuene ble ikke laget.

### Resultat
- `d8c4249` Refleksjonsrapporten: «live-scenarioene for coachen er ikke dokumentert» er fjernet fra kjente begrensninger, siden `coach-live-scenarios.md` er fylt ut (M8). Ordtallet er fortsatt ca. 4560.
- `a6bb9a4` Testskjemaet: testperioden er satt til 06.12–14.12.
- `2c54b48` Sporbarhet, kriterium 3 «Manuelle testplaner»: endret fra 🟨 til ✅ med henvisning til PR #142, der alle tilfellene M1–M10 er ført inn.
- Emilie bekreftet at Vercel-duplikatet er slettet.
- Uendret: kriterium 5 (duplisering, ingen kodeendringer) og kriterium 1 (commit-historikken kan ikke rettes i etterkant, og rapporten forklarer den) står fortsatt som 🟨.

### Åpne punkter
Ingen.
