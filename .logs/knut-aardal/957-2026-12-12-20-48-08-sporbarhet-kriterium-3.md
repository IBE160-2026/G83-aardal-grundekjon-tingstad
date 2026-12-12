# Sporbarhet: kriterium 3 og PR #112–#121

## 2026-12-12 kl. 20:48 — Knut Aardal

### Oppgave
Oppdatere `sensorveiledning-sporbarhet.md`: sette kriterium 3 til ✅ hvis bevisene holder, og legge inn PR #112–#121 som bevis i radene for kriterium 1 og 2 (oppgave fra møtet 2026-12-12).

### Prompts
> Oppdater sensorveiledning-sporbarhet.md: sett kriterium 3 til ✅ hvis bevisene holder, og legg inn PR #112–#121 som bevis i radene for kriterium 1 og 2. Se .docs/mote-2026-12-12.md og .logs/knut-aardal/issues.md.

> ja, push og lag PR

### Plan
- Lese møtereferatet, `issues.md`, sporbarhetsfila, sensorveiledningens kriterium 3, `testskjema.md`, `coach-live-scenarios.md` og Emilies M6-logg.
- Hente PR #112–#121 med `gh` (nummer #118 og #120 er issues, ikke PR-er) og sjekke CI på `main`.
- Vurdere hver kriterium 3-rad for seg, og legge til en 2026-12-12-oppføring i radene for kriterium 1, 2 og 3 på branchen `docs/sporbarhet-2026-12-12`.

### Resultat
- Commit `d18f522` på `docs/sporbarhet-2026-12-12`, pushet og åpnet som [PR #122](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/122).
- Kriterium 3: tre av fire rader satt til ✅ (automatiserte tester, feilhåndtering/sikkerhet, kodegjennomgang). «Manuelle testplaner» står fortsatt som 🟨, fordi:
  - M8 er merket OK i `testskjema.md`, men `coach-live-scenarios.md` sier fortsatt «Ikke kjørt ennå», og møtet ga M8 til Emilie.
  - M9 ble kjørt 2026-12-09, før 113-setningen (#119), og må kjøres på nytt.
  - M6 og M10 er kjørt (Emilies logg), men står ikke i skjemaet. Skjermbildene til M7–M9 og feltene for commit og PC/nettleser er tomme.
- Kriterium 2: oppføringer i radene for kjerneflyter (#112, #113, #119), omfang (R14, #121) og avvik (kjente begrensninger, #116, #121).
- Kriterium 1: oppføringer i alle åtte radene (dokumenter oppdatert, issue-ID i branch/commit/PR, små PR-er, GitHub Issues tatt i bruk, prompts, «Avvik fra KI-forslaget» i møtereferatet, beslutninger, samarbeid). Raden «Branches, pull requests, issues» sa tidligere at gruppa ikke brukte GitHub Issues; den nye oppføringen viser GH-111, GH-118 og GH-120.
- Prettier-sjekk på fila er grønn. CI på `main` var grønn etter #119; kjøringen for #121 pågikk.
- Avvik fra oppdraget: kriterium 3 ble ikke satt til ✅ for hele kriteriet, bare for radene der bevisene holder.

### Åpne punkter
- Sett raden «Manuelle testplaner» (kriterium 3) til ✅ når M8-liveresultatene er i `coach-live-scenarios.md`, M9 er kjørt på nytt med 113-setningen, og M6, M10, skjermbildene til M7–M9 og commit/PC står i `testskjema.md`.
- Avklar med Caroline at M8 i `testskjema.md` (OK 09.12) stemmer, når `coach-live-scenarios.md` sier at live-scenarioene ikke er kjørt.
