# Prompts i sesjonslogg

## 2026-11-30 kl. 20:46 — Knut Aardal

### Oppgave
Finne ut hva sensorveiledningen sier om å ta vare på prompts, sjekke om `.logs/` faktisk inneholder prompt-teksten, og oppdatere `sesjonslogg`-skillen slik at promptene lagres ordrett framover.

### Prompts
> sier sensorveiledningen noe om å ta vare på promptene?

> sjekk om loggene i .logs inneholder prompt-teksten

> ja, oppdater skillen

> ja, commit og push

> git pull

> I c:\Users\KnutØsttveitAardal\IBE160\flexpt\.docs\sensorveiledning-sporbarhet.md står det at Krav fra sensorveiledningen om lagrede prompts og KI-økter ivaretas av .logs/<bruker>/ via sesjonslogg. Stemte ikke dette? Er det ikke lagret noen prompts der?

> ja, oppdater raden og lag PR

> git pull

### Plan
- Søke i `.docs/sensorveiledning-del1.md` etter prompt-krav.
- Gå gjennom alle loggfilene i `.logs/` og se etter prompt-tekst og eksporterte KI-økter.
- Legge til en «Prompts»-seksjon i skillen og CLAUDE.md.

### Resultat
- Sensorveiledningen (kriterium 1, 30 %) ber om «lagrede prompts og KI-økter» (linje 17, 45 og 66). For karakteren A–B må prompts være «dokumentert og koblet til konkrete endringer» (linje 72).
- 63 filer og 72 økter ble gjennomgått. «Oppgave» er bare et referat i tredjeperson, og ingen logger siterer prompts ordrett. Rundt 12 økter har en seksjon om KI-forslag som ble avvist eller rettet. Det eneste lagrede prompt-sporet er research-prompten i `.docs/planning-artifacts/research/domain-training-plan-rules-2026-10-31/`. Det ligger ingen eksporterte økter (`.jsonl`) i repoet.
- `.claude/skills/sesjonslogg/SKILL.md`: ny underseksjon `### Prompts` i malen, mellom Oppgave og Plan, og en egen regelseksjon «Prompts — ordrett, ikke referert». Den dekker ordrett sitat, korte beslutningssvar med kontekst, AskUserQuestion-svar, forkorting av innlimte blokker, fjerning av hemmeligheter og automatiske kjøringer. Beskrivelsen er oppdatert, og fortsettelsesseksjoner har nå fem underseksjoner.
- `CLAUDE.md`: Sesjonslogg-regelen nevner nå «Oppgave + Prompts + Plan + Resultat + åpne punkter».
- Committet på grenen `chore/sesjonslogg-prompts` (`5afec22`), pushet. PR #72: https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/72. Merk: `.claude/` står i `.gitignore`, men SKILL.md er sporet, så endringen må committes path-begrenset (`git commit -- <fil>`), ikke via `git add`.
- PR #72 er merget (`153648c`). `git pull` på `main` gikk som fast-forward, og `main` er à jour med `origin/main`.
- `.docs/sensorveiledning-sporbarhet.md`, rad «Lagrede prompts og KI-økter»: status endret fra «påbegynt» til en konkret beskrivelse. Loggene har referat fram til PR #72 og ordrette prompts etter den, og eksport av eldre økter gjenstår. Statusen er fortsatt 🟨. Grenen er `chore/sporbarhet-prompts`. PR #73 er merget (`3ed7778`), og `git pull` på `main` gikk som fast-forward.

### Åpne punkter
- Eldre logger har ingen ordrette prompts. Vurder å eksportere et utvalg KI-økter (PRD, arkitektur og et par stories) til `.docs/` som bevis for kriterium 1, uten hemmeligheter.
