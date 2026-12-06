# KI-styring – Emilie Tingstad

Eksempler på at KI-forslag ble avvist, presisert eller rettet i Emilies økter (kriterium 1, «Sporbar KI-bruk»). Alle promptene ligger ordrett i [promptlogg.md](../../.logs/emilie-tingstad/promptlogg.md). Sitatene under er Emilies egne ord, slik de ble skrevet. KI-forslaget er gjengitt kort. Lenken under hvert eksempel viser hvor det er sporet videre.

Hentet ut 2026-12-06 fra Emilies sesjonslogger i [`.logs/emilie-tingstad/`](../../.logs/emilie-tingstad/), promptloggen og rapporten fra kodegjennomgangen av Epic 3. Tilsvarende filer finnes for [Caroline](ki-styring-caroline.md) og [Knut](ki-styring-knut.md). Logger fra før 30.11.2026 er referater, så sitatene fra den perioden er hentet fra promptloggen.

## Avvist

### 1. Lys og mørk modus bare etter systeminnstilling (2026-11-09)

- **KI anbefalte:** at appen følger telefonens innstilling for lys og mørk modus, uten eget valg.
- **Emilie og teamet valgte:** et valg i Profil (lys, mørk eller følg systemet).
- **Spor:** [sesjonslogg UX](../../.logs/emilie-tingstad/996-2026-11-09-22-00-00-ux-flex-pt.md), PRD v1.1 (FR3, Story 1.6). UX i [PR #11](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/11), PRD v1.1 i [PR #12](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/12), og temavalget ble bygget i [PR #31](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/31) (Story 1.3).

### 2. Egne coach-knapper og et søndagsspørsmål (2026-11-11)

- **KI foreslo:** egne coach-knapper på ukeplanen, et spørsmål fra coachen hver søndag om neste uke, og at forslagskortet viser hele øktene før og etter en endring.
- **Emilie:** «La banneret stå der til Mari har registrert sin første økt for uka. Det trenger ikke å være en egen coach knapp der, da den er litt tilgjengelig på den nedre raden uansett. Vi trenger ikke å kunne bla mellom uker.»
- **Resultat:** ny-uke-banner i stedet for søndagsspørsmål, ingen egne coach-knapper, og et forslagskort som bare viser linjene som endres («før → etter»). Teamet avviste også en synlig endringsmarkering på planen (FR15).
- **Spor:** [sesjonslogg UX](../../.logs/emilie-tingstad/996-2026-11-09-22-00-00-ux-flex-pt.md), promptloggen 2026-11-11 19:55. Endringene til PRD: [`a726cb1`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/a726cb1) i [PR #11](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/11).

### 3. Retrospektiv for Epic 1 (2026-11-23)

- **KI foreslo:** å kjøre `bmad-retrospective` for Epic 1 før Epic 2, som neste steg i BMAD.
- **Emilie:** «vi har gjennomgått bibilioteket allerede. fiks loggcomitten. la oss hoppe over retrospective.»
- **Spor:** [sesjonslogg Story 2.1](../../.logs/emilie-tingstad/995-2026-11-23-20-47-00-story-2-1-ovelsesbibliotek.md). Knut kjørte retrospektiven senere ([PR #92](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/92)).

### 4. Promptene inn i de gamle sesjonsloggene (2026-12-03)

- **KI foreslo:** å legge promptene inn i hver eldre sesjonslogg, i en egen seksjon merket «lagt til i etterkant».
- **Emilie:** «vi lar de være i sin egen fil, så bare glem det. Vi vil ikke at sensor skal tro vi har endret noe på sesjonsloggene.»
- **Resultat:** promptene ble et eget arkiv, som nå er første del av [promptlogg.md](../../.logs/emilie-tingstad/promptlogg.md). Sesjonsloggene er ikke endret i etterkant.
- **Spor:** sesjonslogg 988 (refleksjonsrapport), lagt inn med [PR #95](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/95). Promptarkivet ligger i [PR #93](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/93).

### 5. Å bytte ut fire av sitatene i pop-upen (2026-12-04)

- **KI foreslo:** i kodegjennomgangen av Epic 3 å bytte fire av de 24 sitatene, fordi de ikke er egne linjer («Done is better than perfect.» er et kjent uttrykk) eller nevner streaks.
- **Emilie valgte:** «2», altså å beholde lista slik teamet valgte den.
- **Spor:** [sesjonslogg Epic 3 del 2](../../.logs/emilie-tingstad/984-2026-12-04-12-06-17-code-review-epic-3-del-2.md), [rapporten](code-review-epic-3.md), del 2, [PR #83](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/83).

### 6. To rettelser i UI-et som ikke trengtes (2026-12-04)

- **KI foreslo:** at Øktoversikt skulle lese opp «Sett N logget» etter siste sett, og at «Avbryt endring» skulle sette stepperne tilbake.
- **Emilie:** «Dette tenker jeg ikke påvirker brukeropplevelsen noe, så det kan vi bare la være.» og «Det er ikke nødvendig å endre på.»
- **Spor:** [sesjonslogg Epic 3 del 3](../../.logs/emilie-tingstad/983-2026-12-04-12-43-33-code-review-epic-3-del-3.md), [rapporten](code-review-epic-3.md), del 3, [PR #84](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/84).

## Presisert

### 7. Google-kalender og Google-innlogging (2026-10-31)

- **Utgangspunkt:** Emilie ville ha Google-kalender og innlogging med Google, men ba først om en vurdering: «Hvor vanskelig er dette å få til? Ikke endre på noe nå altså, bare svar på spørsmålet».
- **Oppfølging:** hun spurte om det KI-en ikke forklarte godt nok: «hva mener du med dette? Demo-modus trenger en falsk kalenderleverandør bak samme grensesnitt som coachen har […]» og «må man lage en innlogg også som kan brukes i demo modus?»
- **Beslutning:** «okei, jeg tror kanskje vi dropper det for V1». PRD og brief ble ikke endret.
- **Spor:** [sesjonslogg PRD vedlegg C](../../.logs/emilie-tingstad/997-2026-11-08-12-00-00-prd-appendix-c.md), promptloggen 2026-10-31 14:08–14:28.

### 8. Vekter til et nytt program, R13 (2026-12-04)

- **Funn:** i kodegjennomgangen av Epic 3 viste det seg at de loggede vektene aldri følger med til et nytt styrkeprogram, fordi alle vektøvelser byttes ut.
- **Emilie:** «Jeg syns det er litt dumt at vekter til nytt program ikke kommer med. Hvordan kan vi fikse dette?» Av tre alternativer valgte hun: «Jeg syns alternativ C var fin. Vi ønsker nye øvelser, men man vil gjerne få den guidingen på hvilken vekt man bør starte på.»
- **Resultat:** Story 2.7b og PRD v1.7: en ny øvelse viser «I forrige program: <øvelse>, <X> kg» til den er logget. Vekten fylles ikke inn i feltet.
- **Spor:** [sesjonslogg Story 2.7b](../../.logs/emilie-tingstad/985-2026-12-04-11-37-23-story-2-7b-r13-vektveiledning.md), [spec 2.7b](spec-2-7b-r13-load-guidance.md), [PR #81](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/81) og [PR #82](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/82).

### 9. Veiledningen etter et bytte hos coachen (2026-12-04)

- **KI meldte:** at en øvelse som byttes ut av coachen beholder vektveiledningen fra forrige program.
- **Emilie spurte først:** «Hva mener du med at den beholder veiledningen? Mener du den veiledningen om vekt fra tidligere?»
- **Beslutning:** «Ja, det er ikke noe problem. Denne veiledningen er jo for bevegelsesmønsteret, og er jo bare en veiledning, ikke et krav om ny vekt.»
- **Spor:** [sesjonslogg Story 2.7b](../../.logs/emilie-tingstad/985-2026-12-04-11-37-23-story-2-7b-r13-vektveiledning.md).

### 10. Den selvrapporterte lengste løpeturen (2026-12-04)

- **KI skrev:** at testen av «selvrapportert lengste tur» aldri kunne teste det den lovet.
- **Emilie:** «Jeg skjønte ikke helt hva du mente med […]» og «Men for løpeturen så baserer vel programmet seg på den selvrapporterte lengste turen når den lager planen?»
- **Avklaring:** planen bruker den lengste turen. Det er bare en reserveverdi inne i progresjonen som aldri slår til. Testen ble skrevet om til det den faktisk kan vise.
- **Spor:** [sesjonslogg Epic 3 del 1](../../.logs/emilie-tingstad/986-2026-12-04-11-12-42-code-review-epic-3-del-1.md), [PR #80](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/80).

### 11. Gjennomgang ett og ett før retting (2026-12-04)

- **KI ga valget:** rette alle funnene med en gang, la dem stå som oppgaver, eller gå gjennom dem ett og ett.
- **Emilie:** «Gå gjennom dem ett og ett» (del 2 og del 3).
- **Resultat:** under gjennomgangen fant KI-en ut at ett av dens egne forslag ikke trengtes: notatfeltet stopper allerede på 500 tegn. Punktet ble avvist. I del 3 valgte Emilie selv hvilke av de elleve punktene som skulle rettes, og bare de designavvikene som er klassebytter: «Rette det som bare krever å bytte klasser: farge og pil, ikon og notatfeltet. Overskriftene og «hold inne» får stå.»
- **Spor:** [sesjonslogg Epic 3 del 2](../../.logs/emilie-tingstad/984-2026-12-04-12-06-17-code-review-epic-3-del-2.md), [del 3](../../.logs/emilie-tingstad/983-2026-12-04-12-43-33-code-review-epic-3-del-3.md), [PR #83](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/83) og [PR #84](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/84).

## Rettet eller stoppet

### 12. Hjemmetrening uten utstyr i vedlegg C (2026-10-31)

- **KI hadde skrevet:** at øktene byttes til manualversjoner når treningssenteret er stengt.
- **Emilie:** «så gir det ikke mening at øktene skal endres til dumbbell versions, om de ikke har noe utstyr hjemme. Endre heller til kroppsvektøvelser.»
- **Spor:** PRD vedlegg C v0.6, [sesjonslogg PRD vedlegg C](../../.logs/emilie-tingstad/997-2026-11-08-12-00-00-prd-appendix-c.md), promptloggen 2026-10-31 13:41. Endringen: [`274415d`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/274415d) i [PR #8](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/8).

### 13. Mockupene (2026-11-11)

- **KI-ens første mock:** svak markering av valgt alternativ (bare kant) og en tekstknapp for «Se dagens økt».
- **Emilie:** «Her bør "Se dagens økt" være i lik type knapp som den hvor man velger godkjenn, altså en slik rød knapp. På key-screen onboarding så burde det være mer uthevet når man har valgt noe, nå er det litt vanskelig å se hvilken man har valgt. […] Dette gjelder generelt på alle bokser som ligner på disse i designet nå.» Hun ba også om nye fane-ikoner: «profil kan være et menneske-ikon og coach kan være en chatboble.»
- **Spor:** [sesjonslogg UX](../../.logs/emilie-tingstad/996-2026-11-09-22-00-00-ux-flex-pt.md), promptloggen 2026-11-11 20:57. Endringen: [`5076f8a`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/5076f8a) (valgt-stil og fane-ikoner) i [PR #11](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/11).

### 14. Øvelsesbiblioteket (2026-11-23)

- **KI-ens utkast:** navn og vanskelighetsgrad på øvelsene.
- **Emilie rettet:** «Endre "sittende kabelro" til "sittende roing med kabel". Hvordan skal man gjøre kroppsvektro i stang hjemme? […]» og «Hoppende knebøy med kroppsvekt vil jeg ikke si er vanskelig. Pike push ups er mer avansert.» Hun foreslo også pull-ups under et bord for nybegynnere hjemme.
- **Spor:** [sesjonslogg Story 2.1](../../.logs/emilie-tingstad/995-2026-11-23-20-47-00-story-2-1-ovelsesbibliotek.md), `data/exercises/exercises.json`. Rettelsene: [`166e4fc`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/166e4fc), [`17e7b11`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/17e7b11) og [`f59b6d9`](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/commit/f59b6d9) i [PR #23](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/23).

### 15. En PR som havnet på feil branch (2026-12-04)

- **Situasjon:** PR #81 (Story 2.7b) var stablet på #80 og ble merget inn i den gamle branchen i stedet for `main`. KI-en foreslo å starte del 2 av kodegjennomgangen med en gang.
- **Emilie:** «Okei, la oss først fikse den PR'en».
- **Resultat:** ny [PR #82](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/82) mot `main` før arbeidet gikk videre.
- **Spor:** [sesjonslogg Story 2.7b](../../.logs/emilie-tingstad/985-2026-12-04-11-37-23-story-2-7b-r13-vektveiledning.md).

## Når KI-en rettet oss

Styringen gikk begge veier. Disse eksemplene viser at KI-en sa ifra når teamets ønsker brøt med det vi allerede hadde bestemt:

- **Maraton (2026-10-31):** Emilie ønsket en erfaren løper med mål om maraton. KI-en påpekte at målvalgene stopper på halvmaraton, så testprofil D fikk halvmaraton ([sesjonslogg](../../.logs/emilie-tingstad/998-2026-10-31-15-10-00-prd-fixed-goals-testprofiler.md)).
- **Målgruppen (2026-11-09):** Emilie skrev «aktive personer på rundt 18-40 (dobbeltsjekk briefen her hva som står)». Briefen oppgir ingen alder, så det ble logget som teamets antakelse ([sesjonslogg UX](../../.logs/emilie-tingstad/996-2026-11-09-22-00-00-ux-flex-pt.md)).
- **Konfetti og streak (2026-11-09):** Emilie ønsket «litt konfetti når man klarer målene sine» og en ukes-streak. KI-en viste til at PRD og brief utelukker gamification. Streak ble droppet i V1, og motiverende meldinger ble regnet som tilbakemelding. Konfettien kom senere inn som et «bør»-krav (Story 3.8).

## Tall fra kodegjennomgangene

I kodegjennomgangen av Epic 3 (fire deler, 04.12) tok Emilie 3 beslutninger, avviste 3 KI-forslag ved gjennomgangen ett og ett, og godkjente 31 rettelser. Hvert funn fra de fire gjennomgangslagene ble etterprøvd mot koden før det fikk en dom, og funn som ikke holdt, ble avvist med begrunnelse. Se [code-review-epic-3.md](code-review-epic-3.md).
