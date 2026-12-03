# Refleksjonsrapport

## 2026-12-03 kl. 19:52 — Emilie Tingstad

### Oppgave
Lage et førsteutkast til gruppens refleksjonsrapport fra malen i `.docs/reflection-report-template.md` og sensorveiledningen. Claude fyller inn det som finnes i repoet og spør ett spørsmål om gangen om resten. Underveis: hente ut Emilies egne prompts fra Claude Codes lokale transkripsjoner, siden prompts ikke ble lagret ordrett før 30.11, og så pulle og pushe arbeidet.

### Prompts
> Se filen reflection-report-template.md
>
> Vi skal lage en ny fil basert på denne malen som skal være vår refleksjonsrapport rundt faget og arbeidet vi har gjort. Bruk templaten jeg har lastet opp i docs og sensorveiledningen som er lastet opp. Vi ønsker gjerne at du hjelper oss med å lage et førsteutkast til denne. Fyll inn de tingene du allerede vet godt, og spør oss et og et spørsmål rundt ting du ikke er sikker på eller trenger avklaringer på.

> For arbeidsmetodikk er det fint å legge til følgende:
> - De første møtene var fysiske hvor vi hadde idémyldring for å komme frem til app ideen. Her tok vi opptak av møte vårt, slik at vi kunne laste det opp i etterkant og få oppsummert hele diskusjonen vår til en konkret idé. Etter vi brukte KI til dette gikk vi gjennom forslaget og justerte det slik at det ble likt som det vi hadde sett for oss.
> - Vi har hatt jevnlige møter hvor vi har møttes ukentlig for å følge opp arbeidet rundt faget og se om det er noe nytt vi bør ha gjort basert på ting som har blitt gått gjennom på forelesning. De siste ukene i november og desember har disse møtene skjedd oftere da det har vært mer å gjøre.
> - I november startet vi å fordele oppgavene mer mellom oss istedenfor å gjøre alt sammen i plenum. Dette ble gjort for å spare tid rundt byggingen av appen, da selve byggingen krever mye ventetid og ikke ble gjort effektivt når vi gjorde alt samlet på en PC.
> - Møtene har i stor grad foregått på teams, i tillegg til en gruppechat på messenger for jevn kommunikasjon mellom møter.
>
> For fase 2.4 Utviklingsfaser:
> - Vi har ikke spesifikt lagret alle promptene. Vi lastet opp sensorveiledingen tidligere, og trudde claude automatisk da ville passe på at disse promptene ble registrert, og at dette gjerne ville komme i sesjonsloggene, evt at sesjonsloggene var nok. Dette innså vi først at var et krav etter vi så på malen for refleksjonrapporten som vi først så på den 30.november. Her ser vi at man ikke alltid burde stole på at Claude fikser alt for oss, og at vi burde ha fulgt opp dette tydeligere. Knut fikset deretter at prompter også skal bli lagret. Vil du dobbeltsjekke nå at disse promptene blir lagret? og har du tilgang til tidligere prompts vi har hatt sammen?

> ja, få ut mine prompts fra transkipsjonen

> før vi går videre med rapporten, kan vi gjøre en pull og deretter pushe det nye arbeidet vi har gjort her?

> Prøv på nytt å pushe endringene fra denne sesjonen og oppdater sesjonsloggen

> er det mulig å legge promptsene per sesjon inn i sesjonsloggen?

> vi lar de være i sin egen fil, så bare glem det. Vi vil ikke at sensor skal tro vi har endret noe på sesjonsloggene.

> Videre for refleksjonsrapporten:
> 3.2
> En oppstartsutfordring for oss var at ingen av oss hadde jobbet med GIT før, så det tok litt tid før vi lærte oss hvordan man skulle bruke git pull, push og om vi skulle bruke PR eller ikke. Vi fikk en del hjelp av claude med å forstå dette bedre. […]
> - En annen utfordring var at vi alle er i fulltidsjobb og det ikke alltid er like enkelt å finne tid for å diskutere med unntak av våre faste søndagsmøter. […]
>
> [Fullstendig tekst: ventet på BMAD-gjennomgang i forelesning, mye arbeid i november, fordelte builden og lot Claude gjøre mer enn ønsket. Innholdet står i rapportens kapittel 3.2.]

> For kapittel 4:
> 4.1
> Effektivitet og produktivitet:
> - Prosessen har definitivt gått mye raskere pga. AI. Det meste av byggingen ble gjort på under en uke, og grunnet vår mangel på programmeringskompetanse hadde vi aldri klart å bygge dette på så kort tid selv. […]
>
> [Fullstendig tekst for 4.1–4.4: BMAD og Party Mode, API-nøkler, KI som fant hull i PRD og regler (noen ganger for mye), avhengighet, fallgruven med KI-anbefalinger, kontekstvindu og tokenbruk, sammenligning uten KI og samlet vurdering. Innholdet står i rapportens kapittel 4.]

> veldig fint, lag en branch på dette så knut og caroline får tilgang

### Plan
- Leste malen, sensorveiledningen, sporbarhetsmatrisen, brief, README, git-statistikk, kodegjennomgangen av Epic 4, endringsforslaget fra 16.11 og seksjonene «KI-forslag vi avviste» i alle sesjonslogger.
- Skrev utkastet med det som kan belegges i repoet, og merket alt annet med **[SPØR]**.
- La inn gruppens svar om møter, oppgavefordeling, Teams og Messenger, og den ærlige statusen om prompt-lagring.
- Sjekket at Knuts endring av skillen (PR #72, Prompts-seksjon) lå på origin/main. Lokal `main` var ikke oppdatert.
- Hentet ut Emilies meldinger fra de 8 lokale transkripsjonene med et Node-skript. Gikk gjennom teksten manuelt og fjernet Supabase-prosjekt-ID, personlig Vercel-adresse, sesjonstoken, opplysninger om passordets tegn, IDE-stier og lange stacktraces.

### KI-forslag vi avviste, rettet eller presiserte
- Claude antok i utkastet at oppgavefordelingen kunne leses ut fra loggene, og spurte om den. Emilie supplerte med møteform, ukentlige møter og grunnen til at oppgavene ble fordelt i november.
- Claude foreslo å legge promptene inn i hver eldre sesjonslogg, i en egen seksjon merket «lagt til i etterkant». Emilie avviste det. Gamle sesjonslogger skal ikke endres, så sensor ikke tror at historikken er pyntet på. Promptene blir liggende i `.docs/prompts/emilie-tingstad.md`.
- Første `git pull` med `stash -u` feilet fordi `issues.md`-filene hadde lokale endringer. Claude lot dem ligge og hentet med `--autostash` i stedet.

### Resultat
- Ny `.docs/reflection-report.md`: førsteutkast til alle åtte kapitler. Konkrete eksempler: TypeScript 7.0 → 6.0.3, samtidighet og dobbeltklikk, funnene fra Epic 4-gjennomgangen, avviste KI-forslag fra loggene, AD-12 og hemmelighetssøket. Personlige refleksjoner og meningsspørsmål står som [SPØR].
- Ny `.docs/prompts/emilie-tingstad.md`: Emilies prompts ordrett fra 7 økter (31.10–30.11), med lenke til tilhørende sesjonslogger. Et søk etter nøkler og fjernede verdier ga ingen treff.
- `.docs/reflection-report-template.md` (malen fra foreleser) er lagt til i repoet.
- Pull til `504177f` (PR #74, kodegjennomgang Epic 1). Arbeidet er committet på branchen `docs/refleksjonsrapport` og pushet.
- Kapittel 3.2 og 4.1–4.4 er skrevet om med gruppens svar: Git var nytt for alle, vi ventet på BMAD-gjennomgangen, tidspress i november, fulltidsjobb og søndagsmøter, læring, avhengighet og sammenligning uten KI. Claude presiserte en egen påstand i 3.2 som ikke stemte: PR-er ble brukt allerede i oktober, men regelen om én PR per story kom med byggingen.
- `issues.md`: tok med Emilies ukommitterte avkrysning fra 30.11 (migrering 0003 kjørt mot Supabase).

### Åpne punkter
- Knut og Caroline eksporterer egne prompts fra sine lokale Claude Code-transkripsjoner til `.docs/prompts/` (skriptet kan deles).
- Fyll ut [SPØR]-punktene i refleksjonsrapporten, blant annet student-ID, personlige refleksjoner, etikk og 4.2–4.4. Neste spørsmål gjelder avhengighet og forståelse (4.2).
- Carolines `.logs/caroline-grundekj-n/issues.md` har ukommitterte avkrysninger (migreringer kjørt 30.11) på Emilies maskin. De er ikke committet her, siden de ligger i en annen brukers mappe.
