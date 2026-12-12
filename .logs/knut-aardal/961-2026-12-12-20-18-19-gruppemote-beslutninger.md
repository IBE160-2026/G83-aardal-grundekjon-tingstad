# Gruppemøte: beslutninger før innlevering

## 2026-12-12 kl. 20:18 — Knut Aardal

### Oppgave
Lage en liste over beslutningene som gruppa må ta, og deretter gjennomføre gruppemøtet punkt for punkt med en anbefaling fra Claude på hvert punkt. Fortsetter [rydding-issues](962-2026-12-12-20-02-04-rydding-issues.md).

### Prompts
> lag en liste over beslutningene til gruppemøtet

> Vi ønsker å gjennomføre gruppemøtet nå og gå igjennom punkt for punkt. Kom gjerne med din anbefaling til løsning

> [valgte: punkt 1 «Bruk ny profilverdi», punkt 2 «Legg 113 i det faste svaret», punkt 3 «Utenfor v1, samlet i README», punkt 4 «Bekreft koden, oppdater dokumentene»]

> [valgte: punkt 5 «Emilie», punkt 6 «Slett det», punkt 7 «La den stå på», punkt 9 «Nei»]

> [punkt 8a: «Caroline og Emilie skal gjennomføre de resterende testene»; punkt 8b: «Dette må vi komme tilbake til. Men du kan legge inn M1-skjermbilde i README.»; valgte punkt 8c «Knut sporbarhet, alle rapport» og punkt 10 «Beslutninger først, så retrotiltak»]

> [valgte: punkt 11 «Ja, hver sin fil»]

### Plan
- Samle beslutningspunkter fra alle tre `issues.md` og sjekke fakta i koden (`plan.ts`, `medical.ts`, coachgrensen, ingen `@supabase`-pakke).
- Gå gjennom elleve punkter i tre bolker med en anbefaling på hvert.
- Skrive referatet i `.docs/mote-2026-12-12.md` etter malen i `mote-2026-10-31.md`.

### Resultat
- Commit `eea2669` på branchen `docs/mote-2026-12-12` (bygger på `chore/tidy-issues`, PR #115): `.docs/mote-2026-12-12.md` med beslutninger, avvik fra KI-forslaget og en oppgavetabell.
- Beslutningene: lengste løpetur bruker ny profilverdi; 113-setning i det faste medisinske svaret; begrensning av forsøk holdes utenfor v1 og samles i README; R14-koden er riktig og dokumentene oppdateres; Emilie tar API-nøkkel og M8; Vercel-duplikatet slettes; Data API står på; ingen formelle reviews; beslutningene kodes før retrotiltakene; hver rydder sin egen `issues.md`.
- **Avvik fra KI-forslaget (kriterium 1):**
  - Punkt 7: Claude anbefalte å slå av Supabase Data API, men gruppa valgte å la den stå på fordi RLS allerede beskytter tabellene.
  - Punkt 8: Claude foreslo at Knut tok de resterende testene og Caroline installasjonen fra ren klone. Gruppa valgte at Caroline og Emilie tar testene og utsatte installasjonen.
  - Punkt 9: Claude anbefalte formelle GitHub-reviews fremover, men gruppa valgte nei.
  - I oppgavetabellen la Claude Knut som ansvarlig for punkt 1–4 uten at gruppa hadde sagt det; radene er merket «(foreslått)».
- `issues.md`: lukket R11/113, beslutningen om begrensning av forsøk, formelle reviews og gjenbruk av M1-skjermbilde (erstattet av to nye punkter). Punktet om lengste løpetur er merket som besluttet, men implementeringen gjenstår.

### Åpne punkter
- Implementer 113-setningen i `medical.ts`, oppdater FR13 og M9.
- Samle kjente begrensninger i ett avsnitt i README.
- Legg inn et M1-skjermbilde i README.
- Legg skjermbilder av appen i `reflection-report.md`.
- Bekreft hvem som koder punkt 1–4 (foreslått Knut).

## 2026-12-12 kl. 20:23 — Knut Aardal

### Oppgave
Føre inn hvem som koder møtepunktene 1–4.

### Prompts
> jeg kan kode de resterende punktene

### Plan
- Endre «Knut (foreslått)» til «Knut» i oppgavetabellen og notere det under punkt 8 i referatet.
- Lukke punktet i `issues.md`.

### Resultat
- Commit `aa67574` på `docs/mote-2026-12-12` (PR #116), flettet videre inn i `docs/readme-screenshot` (PR #117).
- Punktet «Bekreft hvem som koder møtepunktene 1–4» er lukket i `issues.md`.

### Åpne punkter
Ingen nye. Punktene 1–4 står fortsatt åpne i `issues.md` til de er kodet.
