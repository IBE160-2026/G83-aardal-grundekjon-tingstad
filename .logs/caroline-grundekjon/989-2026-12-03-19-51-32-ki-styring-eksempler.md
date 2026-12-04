# KI-styring-eksempler og promptlogg

## 2026-12-03 kl. 19:51 — Caroline Grundekjøn

### Oppgave

Brukeren ville vite om KI har tilgang til promptene hennes, og ba deretter om å få dem hentet fram for å oppfylle kravet om sporbar KI-bruk i sensorveiledningen (kriterium 1).

### Prompts

> har du tilgang til mine prompts?

> ja hent de frem så jeg tilfredsstiller kravet til sensorveiledningen

### Plan

- Leste kriterium 1 i `.docs/sensorveiledning-del1.md`: lagrede prompts og eksempler på at KI-forslag er presisert, avvist eller rettet.
- Hentet ut alle brukermeldinger fra de lokale Claude Code-transkripsjonene for prosjektet (`~/.claude/projects/…`, 13 økter) med et Node-skript. Søket i appens økter ga for mye støy.
- Gikk gjennom promptene og hentet KI-meldingen før og etter de promptene der brukeren styrte arbeidet, for å få kontekst.
- Sjekket hvilke eksempler som allerede sto i sesjonsloggene, så de ikke ble gjentatt.

### Resultat

- Branch `docs/ki-styring-caroline` laget fra `origin/main`.
- `38178e8`: [promptlogg.md](promptlogg.md) inneholder 203 prompts ordrett, 31.10.–03.12. Én prompt som ikke gjaldt prosjektet er utelatt, og PR-kommandomaler er forkortet. Fila er sjekket for hemmeligheter.
- `bc833ee`: [ki-styring-caroline.md](../../.docs/implementation-artifacts/ki-styring-caroline.md) har 15 eksempler med sitat og lenke til spor:
  - **Avvist:** Postgres, Supabase og Haiku mot anbefalingen, «minst 1 rep», OpenRouter, progresjonstabellen, bokmålskravet for sitatene og oppdelingen av story 1.1.
  - **Presisert:** «produksjon» betydde progresjon, PRD før arkitektur med ett spørsmål om gangen, bare story 1.7 fra foreleserens stories, og ingen endringer som rammer gruppa.
  - **Rettet eller stoppet:** BMAD på feil sted, PRD på `main`, push som ikke var bedt om, CI som ikke ble fulgt, og hvem som laget epicsene.
- Rad 47 og 48 for kriterium 1 i `sensorveiledning-sporbarhet.md` er oppdatert.
- Prettier-sjekken passerer. Ingenting er pushet.

### Åpne punkter

- Hent promptlogg og KI-styring-eksempler for Knut og Emilie fra deres maskiner (transkripsjonene ligger lokalt hos hver enkelt).
