# KI-styring – Caroline Grundekjøn

Eksempler på at KI-forslag ble presisert, avvist eller rettet i Carolines økter (kriterium 1, «Sporbar KI-bruk»). Alle promptene ligger ordrett i [promptlogg.md](../../.logs/caroline-grundekjon/promptlogg.md). Sitatene under er Carolines egne ord, og KI-forslaget er gjengitt kort. Lenken under hvert eksempel viser hvor det er sporet videre.

Hentet ut 2026-12-03 fra de lokale Claude Code-transkripsjonene for prosjektet (13 økter, 203 prompts).

## Avvist

### 1. Databasevalg i arkitekturen (2026-11-16)

- **KI anbefalte:** SQLite lokalt og Turso publisert, Neon som publisert Postgres, og Claude Opus 5.5 som coachmodell.
- **Caroline valgte:** «postgres», «Supabase», «Haiku 5.5».
- **Hvorfor:** Postgres følger foreleserens `technology.md`, Supabase er det gruppa skal publisere på, og Haiku holder kostnaden nede.
- **Spor:** `.memlog.md` i arkitekturmappen markerer anbefalt alternativ ved hvert valg. Se også [sesjonslogg arkitektur v1](../../.logs/caroline-grundekjon/994-2026-11-16-20-44-43-arkitektur-v1.md). Endringen: [`447db07`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/447db07) i [PR #13](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/13) (arkitektur v1) og [`f87104a`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/f87104a) (PRD v1.1: PostgreSQL i stedet for SQLite), inn i `main` med [PR #14](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/14).

### 2. Repetisjoner som teller (2026-11-16)

- **KI anbefalte:** et sett teller bare når alle planlagte repetisjoner er tatt.
- **Caroline valgte:** «Minst 1 rep». Ett sett med minst én repetisjon teller.
- **Spor:** PRD v1.1, [sesjonslogg PRD v1.1](../../.logs/caroline-grundekjon/995-2026-11-16-19-56-17-prd-v1-1.md). Endringen: [`58ec75f`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/58ec75f) i [PR #12](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/12).

### 3. OpenRouter i stedet for Anthropic (2026-11-22)

- **Utgangspunkt:** foreleseren brukte OpenRouter. Caroline spurte: «skal vi bytte til OpenRouter i arkitekturen?»
- **Vurdering:** et bytte ville kreve omskriving av AD-9 (strukturert output og `stop_reason`), og sensor trenger ingen nøkkel i demomodus uansett.
- **Beslutning:** «behold Anthropic og oppdater README med nøkkelinfo».
- **Spor:** [sesjonslogg API-nøkler og README](../../.logs/caroline-grundekjon/993-2026-11-22-19-48-11-api-nokler-readme.md). Endringen: [`9171adb`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/9171adb) i [PR #17](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/17).

### 4. Progresjonstabell på feil grunnlag (2026-10-31)

- **KI foreslo:** en progresjonstabell lagt inn som PRD v0.3. Den bygde på v0.2, mens gruppa i mellomtiden hadde pushet v0.4.
- **Caroline:** «Nei, forkast den». Endringen ble ikke tatt inn.

### 5. Bokmålskrav for motivasjonssitater (2026-11-22)

- **KI påpekte:** epics.md og UX-DR21 krevde «short bokmål lines» og foreslo å holde seg til det.
- **Caroline:** «den regelen kan fjernes, vi vil ha quotesene på engelsk».
- **Resultat:** kravet ble endret til «short English lines» i epics.md og EXPERIENCE.md, og sitatet får `lang="en"`.
- **Spor:** [sesjonslogg motivasjonssitater](../../.logs/caroline-grundekjon/991-2026-11-22-20-43-33-motivasjonssitater-engelsk.md). Endringen: [`ee8b013`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/ee8b013) i [PR #21](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/21); PRD v1.6 fikk unntaket i NFR10 i [`271fb5b`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/271fb5b) ([PR #22](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/22)).

### 6. For stor oppdeling av Story 1.1 (2026-11-18)

- **KI anbefalte:** å dele Story 1.1 i tre stories (skjelett, database, designsystem).
- **Caroline:** «Se bort fra forrige spørsmål. Hva er neste steg?» Story 1.1 ble stående som én story.
- **Spor:** Story 1.1 som én story i epics.md ([`94ea2d8`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/94ea2d8), [PR #15](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/15)) og bygget som én story i [PR #27](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/27).

## Presisert

### 7. «Produksjon» betydde progresjon (2026-10-31)

- **Prompt:** «vi vil gjerne ha en regel for produksjon som matcher FR7».
- **Hva skjedde:** KI tolket «produksjon» som progresjon og sa fra om tolkningen. Regelen ble gjort om til en tabell som bare bruker feltene FR7 faktisk logger, og den gamle R6 («all sets completed») ble fjernet.

### 8. Rekkefølge og arbeidsform før arkitekturen (2026-11-16)

- **Prompt:** «før vi gjør noe mer, begynn med dette: Få UX-endringene inn i PRD-en, og lag v1.1».
- **Oppfølging:** da KI la fram sju spørsmål samtidig, kom «still et og et spørsmål».
- **Hva skjedde:** arkitekturen ble satt på vent til PRD-en var oppdatert, og deretter ble ett valg tatt om gangen. Samme arbeidsform ble krevd for epics: «Gi oss et og et spørsmål vi kan ta stilling til med svaralternativer».

### 9. Relevante stories fra foreleseren (2026-11-22)

- **Prompt:** «se på storiesene foreleser la ut under innlogging … og implementer de relevante for oss».
- **Oppfølging:** KI ville legge flere stories inn i planen. Caroline spurte «er det noen av disse feks som er relevante for vår app?» og valgte bare én: «Ja, legg til 1.7» (glemt passord).
- **Spor:** [sesjonslogg story 1.7](../../.logs/caroline-grundekjon/992-2026-11-22-20-03-51-story-1-7-glemt-passord.md). Story 1.7 ble lagt til i [PR #18](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/18) (PRD v1.3, AD-19, EXPERIENCE.md og epics.md). Samme dag flyttet teamet den til versjon 2 i [PR #20](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/20).

### 10. Lokale endringer skal ikke ramme gruppa (2026-11-16)

- **Prompt:** «forkast den lokale endringen i PRD-en dersom det kun rammer meg. ikke gjør noe som rammer hele gruppen».
- **Hva skjedde:** KI forkastet bare den ukommitterte endringen på Carolines maskin og tok en kopi av den først.

## Rettet eller stoppet

### 11. BMAD installert på feil sted (2026-10-31)

- **KI gjorde:** installerte BMAD i en egen `bmad`-mappe på Skrivebordet.
- **Caroline:** «men jeg vil ha bmad-en inn her..».
- **Resultat:** BMAD ble flyttet inn i prosjektrepoet.
- **Spor:** [sesjonslogg installer BMAD](../../.logs/caroline-grundekjon/998-2026-10-31-13-01-50-installer-bmad.md).

### 12. Endringer kun på en sidegren (2026-10-31)

- **KI gjorde:** la PRD-endringene på grenen `test`.
- **Caroline:** «kan du ikke legge den på main?»
- **Resultat:** PRD v0.2 og researchrapporten havnet på `main`. Det skjedde med direkte push uten PR, og KI påpekte selv at det brøt med arbeidsflyten. Senere endringer gikk gjennom PR.
- **Spor:** [`12ba2f0`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/12ba2f0) på `main` uten PR.

### 13. Push som ikke var bedt om (2026-11-28)

- **KI gjorde:** tolket «gjør en pull request så jeg får siste versjon» som at en PR skulle lages, og pushet en merge-commit (PR #43).
- **Caroline:** «hvorfor har du pushet noe? hva er nytt her?»
- **Resultat:** KI innrømmet at den hadde tolket for mye, gjorde rede for hva pushen inneholdt og ga valget om å lukke PR-en.
- **Spor:** [PR #43](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/43).

### 14. KI fulgte ikke med på CI (2026-11-28)

- **KI gjorde:** avsluttet økta mens CI på PR #56 fortsatt kjørte.
- **Caroline:** «du må følge med på CI».
- **Resultat:** CI viste seg å være rød. KI fant en utdatert E2E-test fra story 3.7 og en ustabil historikktest, og rettet begge på `fix/story-3.7-e2e-historikk`. Lærdommen «vent på grønn CI før merge» ble skrevet i loggen og fulgt resten av prosjektet («følg med på CI for PR #58»).
- **Spor:** [sesjonslogg story 3.7](../../.logs/caroline-grundekjon/985-2026-11-28-23-53-22-story-3-7-historikk.md). CI-feilen ble rettet i [PR #57](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/57) etter [PR #56](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/56).

### 15. Feil svar om hvem som laget epicsene (2026-12-01)

- **Caroline spurte:** «er det jeg som lagde epicsene for dette? trodde det var emilie?»
- **Resultat:** KI sjekket git-historikken i stedet for å gjette. Svaret var at Knut laget epics.md (commit `94ea2d8`) og at Epic 4 er Carolines.

## Eksempler fra kode og gjennomgang

Disse står allerede i sesjonsloggene og blir ikke gjentatt her:

- Story 3.1–3.8 og 4.1–4.5: seksjonen «KI-forslag som ble rettet» i hver logg under [`.logs/caroline-grundekjon/`](../../.logs/caroline-grundekjon/). Eksempler er feilregnede testforventninger, skript som ødela regex og typer, og en slettet gren med en upushet commit.
- [code-review-epic-4.md](code-review-epic-4.md): 33 funn fra KI-gjennomgangen. 14 ble rettet, 14 avvist med begrunnelse (blant annet mot DESIGN.md), 3 utsatt og 2 avgjort av teamet.
