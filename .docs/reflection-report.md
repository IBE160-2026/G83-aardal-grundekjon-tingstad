# Refleksjonsrapport - Programmering med KI

> **Status: førsteutkast.** Punkter merket **[SPØR]** er ting vi må avklare eller skrive selv. Fjern merkene og denne boksen før innlevering.

## 1. Gruppeinformasjon

**Gruppenavn:** G83 (aardal-grundekjon-tingstad)

**Gruppemedlemmer:**
- Knut Aardal - [SPØR: student-ID/e-post]
- Caroline Boman Grundekjøn - [SPØR: student-ID/e-post]
- Emilie Tingstad - [SPØR: student-ID/e-post]

**Dato:** [SPØR: dato for innlevering]

---

## 2. Utviklingsprosessen

### 2.1 Oversikt over prosjektet

Vi har laget **Flex PT**, en mobil-først webapp som fungerer som en digital personlig trener for styrketrening og løping, med en KI-coach. Brukeren oppgir mål, erfaring og antall økter i uka, og får en ukeplan som er generert av en regelmotor (reglene R1–R14 i PRD-en), ikke av språkmodellen. Brukeren logger øktene sett for sett, og neste uke bygger på det som faktisk ble gjort (progresjon for vekt, repetisjoner og løpedistanse). I Coach-fanen kan brukeren skrive fritt, for eksempel «jeg er borte torsdag til søndag». Coachen gjør meldingen om til et konkret planforslag som motoren validerer mot reglene, og brukeren godkjenner eller avviser det.

Hovedmålet var å løse et problem vi fant i product brief: faste treningsprogram tåler dårlig at uka endrer seg, og løping og styrke planlegges ofte i ulike apper. Det vi ville vise, var at planen kan justeres gjennom samtale uten at KI-en får bestemme tallene. Modellen leverer bare ord (dager og øvelsesnavn), og motoren avgjør hva som er trygt og realistisk. Smerte og symptomer fanges i kode og får et fast svar som aldri går til modellen.

Appen er publisert på <https://flexpt.vercel.app/>. Alle fire epics (konto og skall, plan, logging og progresjon, coach) er bygget, til sammen 26 stories. Glemt passord (FR18) flyttet vi bevisst til versjon 2, fordi vi ikke ville kjøpe et avsenderdomene for e-post (PRD §6).

### 2.2 Arbeidsmetodikk

**Oppgavefordeling.** Vi jobbet story for story. Hver story fikk en egen branch, commits og pull request med story-ID i navnet (for eksempel `feat/story-2.1-ovelsesbibliotek`). Sesjonsloggene i `.logs/` viser omtrent denne fordelingen: [SPØR: stemmer dette?]
- Knut: epics og stories, sprint planning, Epic 1 (prosjektskjelett, innlogging, tema, demo, slett konto).
- Caroline: PRD v1.1, arkitektur, Epic 3 og 4 (logging, progresjon, coach), kodegjennomgang av Epic 4, repo-opprydding.
- Emilie: PRD-avklaringer og vedlegg, UX-dokumentene (DESIGN.md, EXPERIENCE.md, mockups, wireframes), publisering (Story 1.6), øvelsesbibliotek, planmotor, ukeplan og onboarding (Epic 2).

**Møter og samarbeid.**
- De første møtene var fysiske og brukt til idémyldring for å finne appideen. Vi tok opp møtet, lastet opptaket opp i etterkant og lot KI oppsummere diskusjonen til en konkret idé. Deretter gikk vi gjennom forslaget og justerte det til det vi hadde sett for oss (resultatet ble product briefen).
- Vi har hatt faste ukentlige møter for å følge opp arbeidet og sjekke om noe fra forelesningene burde gjøres annerledes. De siste ukene i november og i desember har vi møttes oftere fordi det var mer å gjøre.
- I november begynte vi å fordele oppgavene mellom oss i stedet for å gjøre alt sammen i plenum. Bygging av appen innebærer mye ventetid på KI, og det ble ineffektivt når vi satt samlet på én PC. Med en story per person og branch kunne flere stories gå parallelt.
- Møtene foregikk i hovedsak på Teams, med en gruppechat på Messenger for løpende kontakt mellom møtene.

**Verktøy.** Git og GitHub (repo i IBE160-2026): 446 commits fra 7. september til 30. november 2026, rundt 70 pull requests, GitHub Actions som kjører lint, typecheck, enhetstester og E2E-tester på hver PR. Et møtenotat finnes i `.docs/mote-2026-10-31.md`.

**Bruk av KI.** Vi brukte Claude Code gjennom hele prosjektet, styrt av BMAD-skillene: product brief, research, PRD, UX, arkitektur, epics og stories, sprint planning, `bmad-build` (spec per story), `bmad-code-review` og `bmad-correct-course`. Etter hver økt skrev vi en sesjonslogg i `.logs/<bruker>/` med oppgave, plan, resultat, åpne punkter og en egen seksjon «KI-forslag vi avviste, rettet eller presiserte». Reglene står i `CLAUDE.md`. Loggene er prompt- og beslutningsarkivet vårt.

### 2.3 Teknologi og verktøy

- Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 med design-tokens fra DESIGN.md
- Backend: Next.js Server Actions med Zod-validering på serveren; ren planmotor i `src/shared/engine`; innlogging med Better Auth
- Database: PostgreSQL 18 med Drizzle ORM (lokalt i Docker Compose, publisert på Supabase)
- KI-verktøy: Claude Code (utvikling og planlegging). Coachen i appen bruker Anthropic SDK (planlagt modell: Claude Haiku 5.5 for lav kostnad) med en demo-leverandør med innspilte svar, så appen kjører uten API-nøkkel
- Andre verktøy: VS Code, BMAD, Impeccable (designforslag), Docker Compose, Vercel, GitHub Actions, Vitest, Playwright med axe-core, ESLint (med regler for modulgrenser), Prettier

### 2.4 Utviklingsfaser

**Fase 1: Planlegging** (september–november)
- Product brief (17.09.2026) og lærertilbakemelding på den.
- Research på treningsregler: domenerapport og litteraturgjennomgang som ga reglene R1–R14 (progresjon, hvile, smerte/R11).
- PRD fra v0.1 til v1.6, med endringslogg. Endringer fra UX gikk gjennom `bmad-correct-course` ([endringsforslaget](planning-artifacts/sprint-change-proposal-2026-11-16.md)). Brief og PRD har en egen seksjon om avvik.
- UX: DESIGN.md, EXPERIENCE.md, mockups, wireframes, og seks designforslag fra Impeccable. Vi beholdt retningen «Pulsslag».
- Arkitektur: 19 beslutninger (AD-1–AD-19) med begrunnelser og forkastede alternativer i `.memlog.md`, og fem kontroller i `reviews/`.
- Epics og stories: 4 epics og 26 stories med Given/When/Then, deretter sprint planning med readiness-sjekk.
- KI-bruk: Claude Code med BMAD-skillene ovenfor, ett steg og ofte ett spørsmål om gangen. Hver økt er logget i `.logs/`.
- **Om lagring av prompts (ærlig status):** Vi lagret ikke promptene ordrett fra starten. Vi hadde lastet opp sensorveiledningen og antok at Claude da ville sørge for at promptene ble registrert, eller at sesjonsloggene var nok. Loggene var imidlertid bare referater i tredje person. Vi oppdaget først at ordrette prompts er et krav da vi så på malen for refleksjonsrapporten 30. november. Knut oppdaterte da `sesjonslogg`-skillen (PR #72, 30.11.2026), slik at hver logg har en egen «Prompts»-seksjon med brukerens meldinger ordrett. For tiden før dette hentet Emilie ut sine egne meldinger ordrett fra Claude Codes lokale transkripsjoner (3. desember) og la dem i [prompts/emilie-tingstad.md](prompts/emilie-tingstad.md): 7 økter fra 31.10 til 30.11 om PRD-avklaringer, UX, øvelsesbiblioteket og publisering. Hemmeligheter er fjernet. [SPØR: Knut og Caroline må gjøre det samme for sine maskiner, ellers dekker arkivet bare Emilies økter.]

**Fase 2: Utvikling** (november)
- Én branch og PR per story, i rekkefølgen Epic 1 → 4. Hver story startet med en spec (`.docs/implementation-artifacts/spec-*.md`) og endte med en kodegjennomgang der funn ble sortert i «Review Triage Log».
- CI (GitHub Actions) ble satt opp tidlig. Appen ble publisert på Vercel i Story 1.6.
- Etter Epic 4 gjorde vi en samlet kodegjennomgang med fire uavhengige gjennomganger ([code-review-epic-4.md](implementation-artifacts/code-review-epic-4.md)) og en repo-gjennomgang med søk etter hemmeligheter i hele historikken ([repo-hygiene-2026-11-29.md](implementation-artifacts/repo-hygiene-2026-11-29.md)).
- Vi lagde en manuell testplan ([manuell-testplan.md](implementation-artifacts/manuell-testplan.md)) for det automatiske testene ikke fanger (utseende på ekte telefon, skjermleser, ukeskifte, live-coach).
- KI-bruk: `bmad-build` skrev kode og tester ut fra specen. Vi leste diffene, kjørte testene og tok stilling til hvert funn fra review-lagene.

---

## 3. Utfordringer og løsninger

### 3.1 Tekniske utfordringer

**Utfordring 1: Arkitekturen pekte på en versjon verktøykjeden ikke støttet**
- Problem: Arkitekturdokumentet (laget med KI) la TypeScript 7.0 til grunn. Da vi satte opp prosjektskjelettet viste `npm view` at `typescript-eslint` 8.74, som `eslint-config-next` bruker, bare støtter TypeScript under 6.1.
- Løsning: Knut valgte TypeScript 6.0.3 og oppdaterte arkitekturen med dato og begrunnelse.
- KI sin rolle: KI skrev feilen inn i planen, men fant også ut av den da den fikk i oppdrag å sjekke versjonene mot registeret. Lærdommen er at versjoner i et KI-generert dokument må verifiseres før man bygger på dem.

**Utfordring 2: Samtidighet og dobbeltklikk**
- Problem: Flere handlinger kunne gi duplikater eller to nye planversjoner hvis brukeren trykket to ganger eller åpnet to faner (ny uke, godkjenn forslag, nytt 8-ukersprogram, coachmeldinger).
- Løsning: Unike nøkler i databasen, `UPDATE … WHERE … IS NULL`, låsing av plan-uka i én transaksjon og request-id per coachmelding. Vi la inn egne integrasjonstester mot Postgres, for eksempel seks samtidige besøk som gir én ny uke og to samtidige godkjenninger som gir én ny versjon.
- KI sin rolle: Dette stod som akseptansekriterier fra planleggingen, så KI bygde løsningene og testene. Review-lagene fant likevel hull etterpå (se utfordring 3).

**Utfordring 3: Feil som bare kodegjennomgangen fant**
- Problem: I den samlede gjennomgangen av Epic 4 fant fire uavhengige KI-gjennomganger 33 funn. Blant dem: en coachmelding kunne bli stående som `pending` for alltid hvis noe feilet etter at den var «claimet», og full løpedistanse gikk tapt når en løpetur var redusert, slik at neste reduksjon trakk 25 % fra et tall som allerede var redusert. Ordlistene for smerte ga falske treff («strekkøvelser», «skadefri», «jeg har ikke vondt lenger») og bommet på «vondt i knærne».
- Løsning: Vi etterprøvde hvert funn i koden. 14 ble rettet, 14 avvist med begrunnelse, 3 utsatt og 2 avgjort av teamet. Smertelistene ble gjort bredere, men med fjerning av treningsord og enkle negasjoner før matching.
- KI sin rolle: KI skrev feilene og fant dem. Det var først da vi ba om uavhengige gjennomganger med ulike oppdrag at feilene dukket opp.

### 3.2 Samarbeidsutfordringer

- Parallelle branches som bygde på hverandre. Noen PR-er måtte vente på at en annen ble flettet, og en PRD-rettelse fra én av oss kolliderte med en annen (dobbel statuslinje i PRD-en etter fletting, rettet i `3d51348`).
- En duplisert Vercel-kobling måtte kobles fra ([logg](../.logs/caroline-grundekjon/990-2026-11-30-13-31-27-vercel-dublett-frakoblet.md)).
- Å gjøre alt sammen på én PC var ineffektivt fordi bygging med KI innebærer mye ventetid. Løsningen var å fordele stories fra november (se 2.2). Prisen var at vi måtte holde PRD, epics og sporbarhetsmatrisen i synk mellom parallelle branches.
- [SPØR: Andre samarbeidsutfordringer? For eksempel flere git-identiteter per person, tidspress mot andre fag, uenighet om designretning.]

### 3.3 KI-spesifikke utfordringer

Eksempler fra sesjonsloggene (der vi noterte hver avvisning og retting):
- **Dårlig kildebruk.** Claude ville oppgi ACSM 2009 som grunnlag for sett og reps. Rapporten brukte kilden bare til 2–10 % økning, så vi skrev «team choice» med en merknad om at forskningen ikke dekker det.
- **Teknologivalg vi ikke delte.** Claude anbefalte SQLite lokalt og Turso publisert, og Neon for publisering. Vi valgte PostgreSQL og Supabase. Claude anbefalte Opus som coach, vi valgte Haiku 5.5 for kostnad.
- **Regler KI foreslo som vi byttet.** Claude ville regne et sett som gjennomført bare med minst like mange repetisjoner som planlagt. Vi valgte minst 1 repetisjon og skrev konsekvensen inn i R6. Claude foreslo at en startet økt kunne fullføres resten av uka. Vi valgte automatisk fullføring ved midnatt (AD-8).
- **For mye på en gang og feil rekkefølge.** Claude samlet sju spørsmål i én melding (vi ba om ett om gangen) og startet arkitekturen før PRD-en var oppdatert (vi stoppet og ba om PRD først).
- **Selvkorrigering.** Claude foreslo å slette `technology.md` fordi den beskriver et annet prosjekt, men rettet seg selv: fila er foreleserens referansestack og står som input i arkitekturen.
- **Overdrevent mange presiseringer.** Claude foreslo seks presiseringer til Story 1.7 (glemt passord). Vi valgte å flytte hele storyen til versjon 2 i stedet.
- **Kodegjennomgang med falske funn.** I Story 1.1 ga 20 funn 6 rettinger, 3 funn som viste seg å være feil da vi kjørte dem (blant annet at `@/`-alias skulle omgå modulgrensene), 10 små funn avvist og 1 utsatt.

- **KI gjorde ikke det vi antok den ville gjøre av seg selv.** Vi trodde Claude ville ta vare på promptene våre fordi vi hadde lastet opp sensorveiledningen. Den gjorde ikke det. Loggene ble referater. Vi oppdaget det først 30. november, og Knut rettet skillen. Lærdommen er at KI gjør det den blir bedt om og ikke alltid det vi tenker at den burde forstå, så krav må sjekkes og følges opp av oss.

Hvordan vi håndterte det: vi lot ikke KI godkjenne sitt eget arbeid. Vi brukte uavhengige gjennomganger, kjørte tester mot påstander, og dokumenterte hver avgjørelse. [SPØR: Er det noe dere vil legge til, for eksempel hallusinerte pakker, kode som så riktig ut men feilet, eller at KI ble tregere i lange økter?]

---

## 4. Kritisk vurdering av KI sin påvirkning

### 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:**
- 26 stories med tester, tilgjengelighetssjekk og dokumentasjon på rundt tre uker (Epic 2–4 ble bygget 26.–29. november). [SPØR: er dette en rimelig beskrivelse av tempoet?]
- Raskest gikk det med repetitivt arbeid: oppsett (Docker, CI), Zod-skjemaer, integrasjonstester mot Postgres, tilgjengelighetstester og sporbarhetsmatrisen. [SPØR: andre oppgaver dere opplevde gikk mye raskere?]

**Læring og forståelse:**
- Vi lærte BMAD-metoden og at en spec per story gjør det mulig å styre KI i små steg.
- Vi lærte treningsregler (progresjon, 10 %-regelen, hvile) fordi vi måtte lese forskningsrapporten for å kunne avvise Claudes kildebruk.
- [SPØR: Hva lærte dere teknisk? For eksempel Next.js, Drizzle, Better Auth, Playwright, samtidighet i databaser.]

**Kvalitet på koden:**
- Tester og tilgjengelighet kom inn fra første story, for eksempel axe i begge tema, 320 px, 200 % tekst og tastaturnavigasjon. Uten KI ville vi neppe ha skrevet like mange tester.
- KI foreslo en ESLint-regel som håndhever modulgrensene mellom `features` og `shared`, og en vakt som leser `pg_constraint` og feiler hvis en ny tabell peker på `user` uten `ON DELETE CASCADE`.

### 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:**
- KI skrev feil som så riktige ut: meldinger som ble stående som `pending`, tapt løpedistanse, smerteord som ga falske treff (se 3.1). Feilene ble funnet gjennom kodegjennomgang, ikke fordi KI selv varslet om dem.
- Kodegjennomgangen kunne også ta feil. I Story 1.1 var 3 av 20 funn feil.

**Avhengighet og forståelse:**
- [SPØR: Opplevde dere at dere ikke forsto koden dere leverte? Var det deler dere ikke kunne forklare uten KI?]

**Kreativitet og problemløsning:**
- Claude la ofte fram anbefalinger med valg A/B. Vi måtte aktivt velge i stedet for å godta første forslag. [SPØR: begrenset KI kreativiteten deres, for eksempel i designet? Dere kjørte Impeccable for å få flere designforslag.]

### 4.3 Sammenligning: Med og uten KI

- Uten KI ville omfanget blitt mye mindre: kanskje to eller tre epics i stedet for fire, og færre tester. [SPØR: er dere enige?]
- Vanskeligst uten KI: samtidighetstester, tilgjengelighet og dokumentasjonsmengden.
- Lettest uten KI: små justeringer vi måtte forklare KI i lengde.
- Sluttresultatet: [SPØR: bedre, dårligere eller bare annerledes?]

### 4.4 Samlet vurdering

[SPØR: Netto positiv eller negativ, og hva er viktigste lærdom? Utkast: KI var netto positiv fordi vi styrte den med spec, tester og uavhengig review. Uten dette hadde feilene i 3.1 havnet i den leverte appen.]

---

## 5. Etiske implikasjoner

### 5.1 Ansvar og eierskap
- Vi er ansvarlige for koden vi leverer, også der KI skrev den. Vi sikret kvaliteten med tester, CI og review, og vi avviste og rettet forslag (se 3.3).
- Appen gir treningsråd. Derfor har vi satt kjøreregler i kode: smerte og akutte symptomer får et fast svar som aldri går til modellen, og en plan kan bare endres gjennom regelmotoren.
- [SPØR: Hva mener dere om opphavsrett til KI-generert kode, og om kilder KI bruker?]

### 5.2 Transparens
- Vi dokumenterte KI-bidraget gjennom sesjonslogger per økt, `Co-Authored-By`-linjer på commits og PR-beskrivelser med merket «Generated with Claude Code».
- [SPØR: Hvilke konsekvenser tror dere det har å ikke være åpen om KI-bruk i en studiesammenheng og i arbeidslivet?]

### 5.3 Påvirkning på læring og kompetanse
- [SPØR: Hvilke ferdigheter risikerer dere å ikke utvikle? Hvordan balanserer dere effektivitet og læring?]

### 5.4 Arbeidsmarkedet
- [SPØR: Egne refleksjoner om roller, karriere og hva som blir viktigere. Utkast: spesifikasjon, testing og kritisk review blir viktigere, ren koding blir mindre sentralt.]

### 5.5 Datasikkerhet og personvern
- Vi delte kode, planleggingsdokumenter og testprofiler (fiktive) med Claude Code. Vi delte ikke personopplysninger fra ekte brukere.
- Appen sender bare meldingen, ukeplanen og fem treningsfelt til språkmodellen (AD-12), aldri navn, e-post, notater eller historikk. Meldingstekst skrives aldri til loggen. En test sjekker feltene.
- Hemmeligheter ligger ikke i repoet. `.env` er ignorert, vi har `.env.example`, og vi søkte hele historikken (464 commits) etter nøkler og tokens.
- Risikoer vi er kjent med: innlogging har ingen grense for antall forsøk i v1 (dokumentert i README og `deferred-work.md`), og KI-verktøy ser koden i prosjektmappen. [SPØR: noe mer om dataene dere delte, for eksempel om e-postadresser i git-historikken?]

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
- Arkitekturen ligger i tydelige mapper (`src/features/*`, `src/shared/*`) med lint-regler som håndhever grensene. Den samlede review-en fant duplisert tekst mellom klient og server (samlet i `text.ts`), men ingen død kode.
- Feil i KI-kode var vanskeligst å finne når den var logisk, ikke syntaktisk (samtidighet, grensetilfeller). Der hjalp bare tester og uavhengig review.
- [SPØR: Er KI-koden like forståelig som kode dere ville skrevet selv?]

### 6.2 Standarder og beste praksis
- KI fulgte ikke alltid beste praksis uten at vi ba om det. Eksempler: versjonene i arkitekturen (3.1), kildebruken for treningsvolumet (3.3), og en purity-regel som slapp gjennom `fs`, `http` og `Date.now()` (rettet i Story 1.1).
- Konsekvens: vi validerer KI-forslag mot dokumentasjon, registeret (`npm view`) og tester.

### 6.3 Fremtidig utvikling
- [SPØR: Egne vurderinger. Utkast: spec-drevet utvikling og automatisk review blir normalen; ferdigheter som problemformulering, testdesign og kritisk lesing blir viktigere.]

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer
1. Styr KI med små, skrevne steg (brief → PRD → arkitektur → stories → spec per story). Da kan vi spore hvert stykke kode tilbake til et krav.
2. La ikke KI vurdere sitt eget arbeid alene. Uavhengige gjennomganger og tester fant feil KI selv ikke varslet om.
3. La reglene som må være riktige ligge i kode og ikke i modellen (planmotor, medisinsk filter).
4. Dokumenter avvisningene. Det er i dem vi viser at vi styrte KI.
5. [SPØR: Egne lærdommer?]

### 7.2 Hva ville dere gjort annerledes?
- Tekniske valg: [SPØR]. Mulig: sette opp CI og publisering tidligere, og avgjøre OpenRouter mot Anthropic SDK (AD-9) før Epic 4.
- Bruk av KI: lese vurderingskriteriene (sensorveiledning og refleksjonsmal) selv og sette opp prompt-lagring fra dag én, i stedet for å anta at KI tar seg av det. [SPØR: mer?] Mulig også: kjøre uavhengig review etter hver epic, ikke bare Epic 4.
- Samarbeid og organisering: [SPØR]

### 7.3 Anbefalinger
- [SPØR: Egne råd. Utkast: skriv spec først, la KI stille ett spørsmål om gangen, verifiser versjoner og kilder, kjør tester før dere stoler på noe, og logg avvisninger underveis, ikke i etterkant.]

### 7.4 Personlig refleksjon (individuelt)

**Knut Aardal:**
[SPØR: Knut skriver selv.]

**Caroline Boman Grundekjøn:**
[SPØR: Caroline skriver selv.]

**Emilie Tingstad:**
[SPØR: Emilie skriver selv.]

---

## 8. Vedlegg

- GitHub: <https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad>
- Publisert app: <https://flexpt.vercel.app/>
- Planlegging: [brief](planning-artifacts/briefs/brief-flex-pt-2026-09-17/brief.md), [PRD](planning-artifacts/prd-flex-pt.md), [arkitektur](planning-artifacts/architecture/architecture-G83-aardal-grundekjon-tingstad-2026-11-16/ARCHITECTURE-SPINE.md), [UX](planning-artifacts/ux-designs/ux-G83-aardal-grundekjon-tingstad-2026-11-09/), [epics](planning-artifacts/epics.md)
- Kvalitetssikring: [kodegjennomgang Epic 4](implementation-artifacts/code-review-epic-4.md), [manuell testplan](implementation-artifacts/manuell-testplan.md), [repo-hygiene](implementation-artifacts/repo-hygiene-2026-11-29.md)
- Sporbarhet mot sensorveiledningen: [sensorveiledning-sporbarhet.md](sensorveiledning-sporbarhet.md)
- Sesjonslogger: `.logs/`
- [SPØR: skjermbilder av appen?]

---

**Ordantall:** [fylles ut til slutt]

**Forventet lengde:** 3000-5000 ord
