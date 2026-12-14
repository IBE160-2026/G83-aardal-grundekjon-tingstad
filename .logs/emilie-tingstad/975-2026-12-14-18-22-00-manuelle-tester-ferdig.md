# Manuelle tester ferdig

## 2026-12-14 kl. 18:22 — Emilie Tingstad

### Oppgave
Fullføre de manuelle testene: kjøre resten av M6 mandag, legge inn skjermbildene og føre resultatene inn i testskjemaet.

### Prompts
> gå til main

> Yes, jeg er klar for å gjøre ferdig manuelle tester

> Jeg har fortsatt terminalen fra lørdag åpen. Skal jeg likevel bruke "docker compose up -d"?

> Jeg har nå lagt inn skjermbildene i mappen. Får du disse opp?

> Ja, du kan gjøre det om du kanskje legger inn i testskjema hva hvert skjermbilde viser istedenfor? [på spørsmålet om å gi skjermbildene standardnavn]

> Det sto ikke i testplanen at jeg skulle teste fortsett, men jeg kan teste det også. Kan du sende meg instruksjonene på nytt isåfall?

> Valgte fortsette nå, men siden jeg allerede hadde registrert dagens økt først, så ble det sånn her: [skjermbilde av Uke etter «Fortsett med dette»]

> ja, noter det under M8.

### Plan
- PR #127 var merget. Byttet til `main` og pullet, la promptloggen til side under byttet og slettet branchen.
- Docker-miljøet fra lørdag kjørte fortsatt (`docker compose ps`), så det trengte ikke startes på nytt.
- Så gjennom alle nye skjermbilder og Carolines bilder fra M7–M9, ga dem standardnavn og førte inn hva hvert bilde viser.
- Ga oppskrift på «Fortsett med dette» i dag. Kontrollerte svaret i den lokale databasen.
- Branch `docs/manuell-test-skjermbilder`. Renamingen ble først staget på `main` og flyttet til branchen før commit.

### KI-forslag vi avviste, rettet eller presiserte
- **Presisert:** Emilie ville at skjermbildene skulle beskrives i testskjemaet, ikke bare få nye navn, siden de nye navnene er kortere enn de opprinnelige.
- **Rettet av KI:** Emilie mente at «Fortsett» ikke sto i testplanen. KI viste til trinn 5–6 i M6, og Emilie testet det.
- **Presisert av KI:** «Neste uke etter Fortsett» kan ikke testes før 21.12, som er etter innleveringen. Det er ført under «Ikke testet og hvorfor», ikke skjult.
- **KI-observasjon som ble avkreftet:** KI meldte at M9-bildene viste smertesvaret uten 113-setningen. Det gjaldt bare runden fra 9.12. Caroline hadde allerede tatt en retest med 113 (`m9-05`, `m9-06`).
- **KI-observasjon som ble notert:** I `m8-01` sier coachens tekst «torsdag og lørdag», mens forslagskortet endrer fredag og søndag. Emilie valgte å notere det under M8.

### Resultat
- `2874386` 21 skjermbilder har fått navnet `manuell-test-m<nr>-<løpenr>-<beskrivelse>.png`: Emilies M5, M6 og M10, og Carolines M7, M8 og M9. Testskjemaet lenker til hvert bilde og beskriver hva det viser. M8-overskriften fikk `#`, og instruksen om filnavn er oppdatert.
- `d764053` M6 er ført inn: Emilie, 12.12 og 14.12, PC og Edge (lokalt), OK.
  - Lokal database: «Ja» ga det gamle programmet `new` og `is_current = false` og et nytt program fra 12.12. «Fortsett» ga ett program med `continue`.
  - Nytt bilde: `manuell-test-m6-06-fortsett.png`.
  - Neste uke etter «Fortsett» er ført under «Ikke testet og hvorfor».
- `1ce722b` M8: avviket mellom coachens tekst og forslagskortet er notert under «Andre notater».
- Alle tilfellene M1–M10 er nå ført inn i testskjemaet.
- `issues.md`: M6-punktet er lukket. Ingen åpne punkter står igjen.

### Åpne punkter
Ingen.
