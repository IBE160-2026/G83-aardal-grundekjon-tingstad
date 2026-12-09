# Refleksjonsrapport - Programmering med KI

> **Status: førsteutkast.** Punkter merket **[SPØR]** er ting vi må avklare eller skrive selv. Fjern merkene og denne boksen før innlevering.

## 1. Gruppeinformasjon

**Gruppenavn:** G83 (aardal-grundekjon-tingstad)

**Gruppemedlemmer:**
- Knut Aardal - 261470 / knut.o.aardal@himolde.no
- Caroline Boman Grundekjøn - 261341 / caroline.b.grundekjon@himolde.no
- Emilie Tingstad - 251609 / emilie.s.tingstad@himolde.no

**Dato:** 14.12.2026

---

## 2. Utviklingsprosessen

### 2.1 Oversikt over prosjektet

Vi har laget **Flex PT**, en mobil-først webapp som fungerer som en digital personlig trener for styrketrening og løping, med en KI-coach. Brukeren oppgir mål, erfaring og antall økter i uka, og får en ukeplan som er generert av en regelmotor (reglene R1–R14 i PRD-en), ikke av språkmodellen. Brukeren logger øktene sett for sett, og neste uke bygger på det som faktisk ble gjort (progresjon for vekt, repetisjoner og løpedistanse). I Coach-fanen kan brukeren skrive fritt, for eksempel «jeg er borte torsdag til søndag». Coachen gjør meldingen om til et konkret planforslag som motoren validerer mot reglene, og brukeren godkjenner eller avviser det.

Hovedmålet var å løse et problem vi fant i product brief: faste treningsprogram tåler dårlig at uka endrer seg, og løping og styrke planlegges ofte i ulike apper. Det vi ville vise, var at planen kan justeres gjennom samtale uten at KI-en får bestemme tallene. Modellen leverer bare ord (dager og øvelsesnavn), og motoren avgjør hva som er trygt og realistisk. Smerte og symptomer fanges i kode og får et fast svar som aldri går til modellen.

Appen er publisert på <https://flexpt.vercel.app/>. Alle fire epics (konto og skall, plan, logging og progresjon, coach) er bygget, til sammen 26 stories. I tillegg kom Story 2.7b (vektveiledning når brukeren starter et nytt program, PRD v1.7) etter at kodegjennomgangen av Epic 3 viste at loggede vekter ikke fulgte med til neste program. Glemt passord (FR18) flyttet vi bevisst til versjon 2, fordi vi ikke ville kjøpe et avsenderdomene for e-post (PRD §6).

### 2.2 Arbeidsmetodikk

**Oppgavefordeling.** Vi jobbet story for story. Hver story fikk en egen branch, commits og pull request med story-ID i navnet (for eksempel `feat/story-2.1-ovelsesbibliotek`). Sesjonsloggene i `.logs/` viser denne fordelingen:
- Knut: epics og stories, sprint planning, Epic 1 (prosjektskjelett, innlogging, tema, demo, slett konto), kodegjennomgang av Epic 1 og 2, retrospektiver for alle fire epics, prosesstidslinjen og hooken som lagrer prompts automatisk.
- Caroline: PRD v1.1, arkitektur, Story 2.5–2.7 og Epic 3 og 4 (ny uke, profil, 8-ukersprogram, logging, progresjon, coach), manuell testplan, kodegjennomgang av Epic 4, repo-opprydding og raskere oppstart av demoen.
- Emilie: PRD-avklaringer og vedlegg, UX-dokumentene (DESIGN.md, EXPERIENCE.md, mockups, wireframes), publisering (Story 1.6), Story 2.1–2.4 (øvelsesbibliotek, planmotor, ukeplan og onboarding), kodegjennomgang av Epic 3, Story 2.7b, row level security i Supabase og flere formuleringer i demo-coachen.
- Sammen: den manuelle gjennomgangen av [testplanen](implementation-artifacts/manuell-testplan.md), der vi fordelte punktene mellom oss.

**Møter og samarbeid.**
- De første møtene var fysiske og brukt til idémyldring for å finne appideen. Vi tok opp møtet, lastet opptaket opp i etterkant og lot KI oppsummere diskusjonen til en konkret idé. Deretter gikk vi gjennom forslaget og justerte det til det vi hadde sett for oss (resultatet ble product briefen).
- Vi har hatt faste ukentlige møter på søndager for å følge opp arbeidet og sjekke om noe fra forelesningene burde gjøres annerledes. De siste ukene i november og i desember har vi møttes oftere fordi det var mer å gjøre.
- I november begynte vi å fordele oppgavene mellom oss i stedet for å gjøre alt sammen i plenum. Bygging av appen innebærer mye ventetid på KI, og det ble ineffektivt når vi satt samlet på én PC. Med en story per person og branch kunne flere stories gå parallelt.
- Møtene foregikk i hovedsak på Teams, med en gruppechat på Messenger for løpende kontakt mellom møtene.

**Verktøy.** Git og GitHub (repo i IBE160-2026): 667 commits fra 7. september til 9. desember 2026, rundt 100 pull requests, GitHub Actions som kjører lint, typecheck, enhetstester og E2E-tester på hver PR. Et møtenotat finnes i `.docs/mote-2026-10-31.md`, og [prosesstidslinjen](implementation-artifacts/process-timeline.md) viser arbeidet uke for uke.

**Hvordan verktøyene fungerte.**
- *Git og GitHub:* Vi er vant til Google Docs, der alle ser endringene live. Det vanskeligste var derfor å forstå om vi kunne jobbe samtidig, hva som skjer hvis man glemmer å pulle før man gjør noe mer, og hvordan vårt eget arbeid påvirker de andre. I VS Code var det i starten vanskelig å se hvilken branch man stod på og hvor man skulle pushe. Vi lærte Git best ved å sitte sammen, fysisk og på Teams. Da vi brukte PR-er for PRD-en i starten, leste vi hverandres PR-er før de ble godkjent, for å lære mest mulig. Det sluttet vi med da vi bygde stories, selv om det trolig var der det var viktigst (se 7.2). Branch og PR per story fungerte ellers godt: CI stoppet feil før de nådde `main`, og hver endring kan spores til en story. Når parallelle branches hadde endret de samme dokumentene (PRD, epics og sporbarhetsmatrisen), tok vi det på Messenger og ble enige om hva som var riktig før noen løste konflikten.
- *Teams og Messenger:* Teams brukte vi til de ukentlige møtene, med skjermdeling, planlegging og avklaringer om oppgaven. Det var viktig for oss å være enige, særlig om brief og PRD, så de delene gjorde vi sammen. Messenger var for løpende beskjeder og raske avklaringer mellom møtene.
- *BMAD og Claude Code:* Med BMAD var det lett å se hvor i prosessen vi var og å fortsette der en annen hadde sluttet. `bmad-help` viste raskt hva de andre hadde gjort siden sist. Claude Code var verktøyet vi brukte gjennom hele prosessen, både til å pushe til GitHub og til å forklare det vi var usikre på og utdype anbefalingene sine. Det ble vårt viktigste læringsverktøy.
- *Vercel:* Vi hadde uten å vite det opprettet to Vercel-prosjekter koblet til samme repo, så publiseringen feilet gang på gang. Da vi undersøkte det, fant vi det ekstra prosjektet og slettet det. Etter det var publiseringen grønn.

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
- **Om lagring av prompts (ærlig status):** Vi lagret ikke promptene ordrett fra starten. Vi antok at det holdt å ha lastet opp sensorveiledningen, og at sesjonsloggene var nok, men de var referater i tredje person. Da vi så malen for refleksjonsrapporten 30. november, oppdaget vi kravet. Knut la da en ordrett «Prompts»-seksjon inn i `sesjonslogg`-skillen (PR #72). Promptene fra tiden før hentet hver av oss ut fra Claude Codes lokale transkripsjoner og la i `promptlogg.md` under `.logs/` ([Emilie](../.logs/emilie-tingstad/promptlogg.md), [Caroline](../.logs/caroline-grundekjon/promptlogg.md), [Knut](../.logs/knut-aardal/promptlogg.md)), med hemmeligheter fjernet. Nå legger hooken `scripts/append-prompt.mjs` til hver ny prompt automatisk. Eksempler på hvordan vi styrte KI-en står i KI-styringsfilene for [Emilie](implementation-artifacts/ki-styring-emilie.md), [Caroline](implementation-artifacts/ki-styring-caroline.md) og [Knut](implementation-artifacts/ki-styring-knut.md).

**Fase 2: Utvikling** (november)
- Én branch og PR per story, i rekkefølgen Epic 1 → 4. Hver story startet med en spec (`.docs/implementation-artifacts/spec-*.md`) og endte med en kodegjennomgang der funn ble sortert i «Review Triage Log».
- CI (GitHub Actions) ble satt opp tidlig. Appen ble publisert på Vercel i Story 1.6.
- Etter Epic 4 gjorde vi en samlet kodegjennomgang av Epic 4 med fire uavhengige gjennomganger ([code-review-epic-4.md](implementation-artifacts/code-review-epic-4.md)) og en repo-gjennomgang med søk etter hemmeligheter i hele historikken ([repo-hygiene-2026-11-29.md](implementation-artifacts/repo-hygiene-2026-11-29.md)).
- KI-bruk: `bmad-build` skrev kode og tester ut fra specen. Vi leste diffene, kjørte testene og tok stilling til hvert funn fra review-lagene.

**Fase 3: Kvalitetssikring og dokumentasjon** (desember)
- Kodegjennomgang av Epic 1, 2 og 3 med `bmad-code-review` ([Epic 1](implementation-artifacts/code-review-epic-1.md), [Epic 2](implementation-artifacts/code-review-epic-2.md), [Epic 3](implementation-artifacts/code-review-epic-3.md)), delt i mindre deler. Hvert funn ble etterprøvd i koden før det fikk en dom, og flertallet ble avvist med begrunnelse (i Epic 1 ble 34 av 42 avvist). Rettelsene ble gjort som små commits, de fleste med en ny test.
- Retrospektiv for alle fire epics med `bmad-retrospective` ([Epic 1](implementation-artifacts/epic-1-retro-2026-12-05.md), [2](implementation-artifacts/epic-2-retro-2026-12-06.md), [3](implementation-artifacts/epic-3-retro-2026-12-06.md), [4](implementation-artifacts/epic-4-retro-2026-12-06.md)). Alle fikk dommen «godkjent med åpne punkter». De åpne punktene står i 6.1.
- Endringer som kom ut av gjennomgangene: Story 2.7b (vektveiledning ved nytt program), row level security på alle tabeller etter varsel fra Supabase (PR #101), flere formuleringer i demo-coachen og raskere oppstart av demoen.
- Vi fordelte punktene i den [manuelle testplanen](implementation-artifacts/manuell-testplan.md) mellom oss og testet det de automatiske testene ikke fanger: utseende på ekte telefon, skjermleser, ukeskifte og live-coach.
- Dokumentasjon av prosessen: promptlogger, KI-styringsfiler, [prosesstidslinjen](implementation-artifacts/process-timeline.md) og denne rapporten.
- KI-bruk: KI-en gjennomgikk sin egen kode med flere uavhengige lag, og vi bestemte hva som skulle rettes. Rapporten ble skrevet ved at Claude fylte inn det som kunne belegges i repoet og stilte oss ett spørsmål om gangen om resten.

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
- Problem: I gjennomgangen av Epic 4 fant fire uavhengige KI-gjennomganger 33 funn. En coachmelding kunne bli stående som `pending` for alltid, en redusert løpetur mistet full distanse slik at neste reduksjon ble regnet av et allerede redusert tall, og ordlistene for smerte ga falske treff («skadefri», «jeg har ikke vondt lenger») og bommet på «vondt i knærne».
- Løsning: Vi etterprøvde hvert funn i koden. 14 ble rettet, 14 avvist med begrunnelse, 3 utsatt og 2 avgjort av teamet.
- KI sin rolle: KI skrev feilene og fant dem, men først da vi ba om uavhengige gjennomganger med ulike oppdrag.

### 3.2 Samarbeidsutfordringer

**Ingen av oss hadde brukt Git før** (se 2.2). Claude hjalp oss med å forstå det underveis. Vi brukte PR-er for PRD-endringene allerede i oktober, men regelen om én branch og én PR per story kom først med byggingen. Noen PR-er måtte vente på at en annen ble flettet, en PRD-rettelse kolliderte med en annen (dobbel statuslinje etter fletting, rettet i `3d51348`), og PR #81 ble flettet inn i en gammel branch fordi den var stablet på en annen PR. Den løste vi med en ny PR mot `main` (#82) før vi gikk videre. Det duplikate Vercel-prosjektet er beskrevet i 2.2 ([logg](../.logs/caroline-grundekjon/990-2026-11-30-13-31-27-vercel-dublett-frakoblet.md)).

**Vi ventet på forelesningene før vi tok i bruk BMAD.** Vi møttes jevnlig fra starten, men hadde i perioder lite konkret å jobbe videre med. Ingen av oss har teknisk bakgrunn, så vi valgte å vente til BMAD var gjennomgått i forelesning, framfor å prøve rammeverket på egen hånd. Det ga oss veiledningen vi trengte, men det gjorde at mye av arbeidet havnet i november. Den perioden ble mer stressende enn vi hadde sett for oss. Vi løste det på to måter: vi møttes oftere for å følge opp status, og vi fordelte oppgavene mellom oss. Den første byggingen med BMAD gjorde vi sammen. Deretter bygde vi én story om gangen i stedet for å la KI bygge mange på en gang med goal-kommandoen, fordi vi ville følge BMAD-metoden ordentlig, lære og se utviklingen underveis. Det gjorde det også naturlig å fordele stories mellom oss. Ulempen var at vi stadig traff token-grensene, og det gjorde byggingen tidkrevende.

**Tidspress endret hvor mye vi lot Claude gjøre.** Vi var redde for ikke å bli ferdige i tide, for ikke å rekke å rette feil og for ikke å få testet nok. Derfor delte vi byggingen mellom oss for å få det unnagjort raskt. Det ga mindre tid til hver story enn vi ønsket, og Claude gjorde mer av jobben enn planlagt. Vi ville egentlig vært mer delaktige for å lære mer (se 4.2).

**Vi er alle i fulltidsjobb.** Bortsett fra de faste søndagsmøtene var det vanskelig å finne tid til å diskutere sammen. Dette var også en grunn til at vi fordelte oppgavene og jobbet hver for oss etter jobb. Å bygge sammen på én PC var dessuten lite effektivt, fordi bygging med KI innebærer mye ventetid (se 2.2). Prisen var at PRD, epics og sporbarhetsmatrisen måtte holdes i synk mellom parallelle branches.

### 3.3 KI-spesifikke utfordringer

Eksempler fra sesjonsloggene (der vi noterte hver avvisning og retting):
- **Dårlig kildebruk.** Claude ville oppgi ACSM 2009 som grunnlag for sett og reps. Rapporten brukte kilden bare til 2–10 % økning, så vi skrev «team choice» med en merknad om at forskningen ikke dekker det.
- **Teknologivalg vi ikke delte.** Claude anbefalte SQLite lokalt og Turso publisert, og Neon for publisering. Vi valgte PostgreSQL og Supabase. Claude anbefalte Opus som coach, vi valgte Haiku 5.5 for kostnad.
- **Regler KI foreslo som vi byttet.** Claude ville regne et sett som gjennomført bare med minst like mange repetisjoner som planlagt. Vi valgte minst 1 repetisjon og skrev konsekvensen inn i R6. Claude foreslo at en startet økt kunne fullføres resten av uka. Vi valgte automatisk fullføring ved midnatt (AD-8).
- **For mye på en gang og feil rekkefølge.** Claude samlet sju spørsmål i én melding (vi ba om ett om gangen) og startet arkitekturen før PRD-en var oppdatert (vi stoppet og ba om PRD først).
- **KI gjorde mer i Git enn vi ba om.** Da Knut ba om å pushe briefen, pushet Claude også den lokale BMAD- og Claude-installasjonen. Den la PRD-endringer rett på `main` uten PR, tolket «gjør en pull request så jeg får siste versjon» som at den skulle lage og pushe en PR (#43), og prøvde å merge PR #7 uten review. Vi stoppet det og fikk det rettet hver gang («hvorfor har du pushet noe?»).
- **KI sjekket ikke at arbeidet faktisk var ferdig.** Claude avsluttet en økt mens CI på PR #56 fortsatt kjørte, og CI viste seg å være rød. Etter at Caroline sa «du må følge med på CI», ventet vi på grønn CI før hver merge resten av prosjektet.
- **Tester som så riktige ut, men ikke testet det de lovet.** En test av «selvrapportert lengste tur» testet en reserveverdi i progresjonen som aldri slår til, ikke det planen faktisk bruker. En akseptansetest i Epic 2 bygde på et spesialtilfelle som de ekte øvelsesdataene aldri gir. Begge ble funnet i kodegjennomgangen og skrevet om til det de faktisk kan vise.
- **Kodegjennomgang med falske funn.** I Story 1.1 ga 20 funn 6 rettinger, 3 funn som viste seg å være feil da vi kjørte dem (blant annet at `@/`-alias skulle omgå modulgrensene), 10 små funn avvist og 1 utsatt.

- **KI gjorde ikke det vi antok den ville gjøre av seg selv.** Vi trodde Claude ville ta vare på promptene våre fordi vi hadde lastet opp sensorveiledningen. Den gjorde ikke det. Loggene ble referater. Vi oppdaget det først 30. november, og Knut rettet skillen. Lærdommen er at KI gjør det den blir bedt om og ikke alltid det vi tenker at den burde forstå, så krav må sjekkes og følges opp av oss.

Hvordan vi håndterte det: vi lot ikke KI godkjenne sitt eget arbeid. Vi brukte uavhengige gjennomganger, kjørte tester mot påstander, og dokumenterte hver avgjørelse i sesjonsloggene og KI-styringsfilene.

---

## 4. Kritisk vurdering av KI sin påvirkning

### 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:**
- KI gjorde at prosessen gikk mye raskere. Det meste av byggingen ble gjort på under en uke (Epic 2–4 ble bygget 26.–29. november). Vi har lite programmeringskompetanse, så vi hadde aldri klart å bygge dette selv på så kort tid.
- Raskest gikk det med repetitivt arbeid: oppsett (Docker, CI), validering, integrasjonstester mot databasen, tilgjengelighetstester og sporbarhetsmatrisen.

**Læring og forståelse:**
- BMAD-metoden var interessant å lære. Prosessen deles opp i adskilte steg, og man kan justere én feature om gangen, så det blir enklere å endre én ting uten å rive opp resten.
- Metoden er akademisk og enkel å følge. Den gjorde at vi forsto prosessen og hva vi holdt på med, selv om vi ikke forsto alt det tekniske bak. Derfor kunne vi ta stilling til avklaringsspørsmål og issues som dukket opp underveis. Den var en god støttepartner i hvert steg.
- Teknisk har vi lært mer om API-nøkler og hvordan de kobles opp i systemer vi ikke har brukt før (Vercel, Supabase), og om å bruke GitHub, VS Code og Claude Code.
- BMAD Party Mode var gøy å bruke. Claude skrev muntlig og menneskelig, og når agentene diskuterte med hverandre, fikk vi bedre forståelse for ulike perspektiver på appen, for eksempel fra UX-agenten og arkitekturagenten.
- Vi lærte også om treningsregler (progresjon, 10 %-regelen, hvile), fordi vi måtte lese forskningsrapporten for å kunne avvise Claudes kildebruk (se 3.3).

**Kvalitet på koden:**
- KI viste oss hvor premissene våre gikk imot hverandre, og hvor det var hull i PRD-en og i reglene vi hadde laget. Den tok opp mange spørsmål og sammenhenger vi ikke hadde tenkt på selv. Et eksempel er hva som skjer med en økt som er startet, men aldri fullført, som ble til regelen om automatisk fullføring ved midnatt (AD-8).
- KI forbedret også designet vårt når vi utfordret det. Knut spurte om ukemalen (R4) var nødvendig, eller om coachen kunne bestemme den selv. KI begrunnet hvorfor den må ligge i kode: den kan testes og valideres, og den følger prinsippet om at modellen ikke bestemmer tallene. Regelen ble beholdt, men forenklet.
- Noen ganger gikk dette for langt, og KI problematiserte situasjoner som er svært usannsynlige og som vi ikke syntes trengte å løses. Det gjorde prosessen mer tidkrevende, men det økte presisjonen og gjorde både koden og brukeropplevelsen mer robust hvis noe uventet skulle skje.
- Tester og tilgjengelighet kom med fra første story, for eksempel axe-sjekk i begge tema, 320 px bredde, 200 % tekst og tastaturnavigasjon. Uten KI hadde vi neppe skrevet like mange tester.

### 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:**
- KI skrev feil som så riktige ut (se 3.1 og 3.3). De ble funnet gjennom kodegjennomgang, ikke fordi KI selv varslet om dem.
- Kodegjennomgangen kunne også ta feil eller gi mye støy. I Epic 1 ble 34 av 42 funn avvist etter at vi hadde etterprøvd dem i koden.
- Vi lærte også om svakhetene til KI: kontekstvinduet har en grense, tokenbruken må følges med på, og kvaliteten i en chat blir dårligere etter hvert. Da bør man tømme konteksten og starte en ny økt.

**Avhengighet og forståelse:**
- Man lærer ikke å programmere selv. Hvis KI svikter, har vi ikke kompetanse til å fikse problemene selv, og det skaper en avhengighet som kan være problematisk.
- Vi er svært avhengige av KI for å forstå all koden som er laget, og for å kunne videreutvikle appen. Samtidig mener vi at det er en del av poenget med faget. Faget har gitt oss nok teknisk kompetanse til å forstå hva som gjøres, selv om vi ikke kan skrive det selv. Vi har lært mye om prosessen rundt apputvikling: stegene man må gjennom, UX-arbeidet og hvordan alt henger sammen.
- På grunn av tidspresset i november (se 3.2) lot vi Claude gjøre mer av byggingen enn vi hadde tenkt. Vi ville vært mer delaktige for å lære, men valgte framdrift.

**Kreativitet og problemløsning:**
- Vi var bevisste på ikke å velge det KI foreslo hver gang. Vi leste alternativene og spørsmålene grundig og diskuterte ofte sammen hva som var best (se eksemplene i 3.3).
- Ved mer tekniske valg endte vi ofte med KI sitt forslag, særlig når vi ikke visste nok om alternativene og forskjellene mellom dem. Det kan fort bli en fallgruve at Claude alltid har en anbefaling, for det er lett bare å velge den. Vi prøvde å motvirke det ved å be om forklaring før vi bestemte oss, for eksempel «Hva anbefaler du? jeg forstår ikke helt pros and cons ved disse to valgene» og «kan du skrive dette svaret på norsk?».
- Der vi hadde egen kunnskap, overstyrte vi KI. Knut byttet ut fire av KI-ens progresjonsregler med egne. Emilie rettet hjemmeøktene til kroppsvektøvelser fordi brukeren ikke har manualer hjemme, og justerte vanskelighetsgraden på øvelsene. Fem nye designretninger fra Impeccable avviste vi og beholdt vårt eget design.
- Vi opplever ikke at KI har begrenset kreativiteten vår, selv om den til tider prøvde å få oss til å velge noe annet enn vi ønsket, for eksempel rundt konfetti i appen. Der holdt vi fast på det vi ville ha.

### 4.3 Sammenligning: Med og uten KI

- Uten KI måtte vi ha lært både backend- og frontend-programmering og programmeringsspråkene, og gjort alle stegene i BMAD selv med verktøy vi mestret. Det er omtrent det man lærer gjennom en hel bachelor i programmering.
- Vi hadde derfor ikke klart å lage en app i det hele tatt, og sluttresultatet hadde ikke blitt et fullstendig program.
- Selv om vi hadde kunnet alt dette, ville det trolig vært mange flere feil og bugs vi ikke hadde forutsett. KI hjalp oss å tette hullene og fant regler som motsa hverandre.
- Noe ville likevel vært lettere uten KI: vi hadde forstått all koden vi leverte (se 4.2), sluppet lange diskusjoner om svært usannsynlige tilfeller (se 4.1), og sluppet ventetiden og token-grensene under byggingen (se 3.2).

### 4.4 Samlet vurdering

For oss var KI helt nødvendig, og en svært nyttig og morsom samarbeidspartner. Vi har lært BMAD-metoden og hvordan vi kan samarbeide med KI for å lage en app. Gjennom kurset føler vi at vi har kommet langt forbi «vibe-koding», og at vi har blitt kjent med hva som skjer under panseret når man lager en app. Det har gitt oss mye mer forståelse for programmering. KI ble likevel bare en netto fordel fordi vi styrte den: med planleggingsdokumenter, en spec per story, tester og uavhengig kodegjennomgang. Uten det hadde feilene i 3.1 havnet i appen vi leverte. Den viktigste lærdommen er derfor at KI gjør det den blir bedt om, ikke det vi tror den forstår av seg selv. Krav, tester og gjennomgang må vi stå for selv.

---

## 5. Etiske implikasjoner

### 5.1 Ansvar og eierskap
- Vi er ansvarlige for koden vi leverer, også der KI skrev den. Vi sikret kvaliteten med tester, CI og review, og vi avviste og rettet forslag (se 3.3).
- Appen gir treningsråd. Derfor har vi satt kjøreregler i kode: smerte og akutte symptomer får et fast svar som aldri går til modellen, og en plan kan bare endres gjennom regelmotoren.
- Kilder og opphav: KI brukte ACSM 2009 som kilde for noe kilden ikke dekker (se 3.3), og i kodegjennomgangen av Epic 3 påpekte KI at noen av de 24 motivasjonssitatene i appen, som «Done is better than perfect», er kjente uttrykk og ikke våre egne linjer. Vi valgte å beholde dem. De er uttrykk som ikke kan knyttes til bestemte personer, så vi så ikke på opphavsrett som et problem her.
- Eierskap: Vi mener vi eier koden. Ideene, kravene og valgene er våre, og de er grunnlaget for alt Claude skrev. Samtidig hadde vi ikke klart å skrive koden uten Claude, og Claude hadde ikke kunnet lage denne appen uten oss. Vi ser det som et samarbeid der begge parter var nødvendige, men der ansvaret ligger hos oss.

### 5.2 Transparens
- Vi dokumenterte KI-bidraget gjennom sesjonslogger per økt, `Co-Authored-By`-linjer på commits og PR-beskrivelser med merket «Generated with Claude Code».
- Vi passet på at dokumentasjonen ikke ble endret i etterkant. Da Claude foreslo å legge promptene inn i de gamle sesjonsloggene, sa Emilie nei: «Vi vil ikke at sensor skal tro vi har endret noe på sesjonsloggene.» Da loggene ble samlet i én mappe per person, krevde Knut at de bare ble flyttet: «Jeg ønsker ikke at selve loggene blir redigert.» Flyttingen vises som rene navneendringer i git.
- Å skjule KI-bruk er en risiko for troverdigheten. Det handler om forventninger: vet mottakeren at mye er laget med KI, forventer de ikke at avsenderen kan stå inne for hver detalj. Blir arbeidet presentert som eget, forventer de at avsenderen kan forklare alt. Det er svært uheldig ikke å kunne svare på hvorfor man har kommet fram til et svar fordi KI laget det, og enda verre hvis man har skjult at KI ble brukt. Slik fungerer det i jobbene våre, og det samme gjelder på studiet.

### 5.3 Påvirkning på læring og kompetanse
- Vi lærte ikke å skrive eller lese kode, og vi er avhengige av KI for å videreutvikle appen (se 4.2). Under tidspresset i november valgte vi framdrift framfor læring.
- Til gjengjeld lærte vi mye om testing, både automatiske og manuelle tester, og vi forstår nå hva man tester og hvorfor. Vi lærte BMAD-metoden, hva som skjer bak en app, prosessen fra idé til ferdig produkt og de ulike rollene i et utviklingsteam. Balansen for oss ble å forstå og styre prosessen, selv om vi ikke kan programmere den selv.

### 5.4 Arbeidsmarkedet
- Vi jobber som konsulenter og analytikere og ser allerede hvor mye mer produktive vi blir med KI. En verdivurdering som før tok tre arbeidsdager, kan nå lages på én til to timer.
- Kritisk tenkning og fagkunnskap blir viktigere, og det blir et krav å kunne bruke KI-verktøyene effektivt. Oppgaver som nyutdannede typisk har gjort, som å finpusse presentasjoner til de er perfekte, blir mindre viktige.
- Når så mange oppgaver blir tatt over av KI, tror vi mellommenneskelige ferdigheter som kommunikasjon, endringsledelse og motivasjon blir enda viktigere.

### 5.5 Datasikkerhet og personvern
- Vi delte kode, planleggingsdokumenter og testprofiler (fiktive) med Claude Code. Vi delte ikke personopplysninger fra ekte brukere.
- Vi valgte bevisst å ikke be om sensitive opplysninger som navn, vekt, høyde eller fødselsdato. Ved registrering ber appen bare om e-post og passord. Da slapp vi utfordringer med personvern, og i dette prosjektet ville vi ikke gjort det annerledes.
- Appen sender bare meldingen, ukeplanen og fem treningsfelt til språkmodellen (AD-12), aldri navn, e-post, notater eller historikk. Meldingstekst skrives aldri til loggen. En test sjekker feltene.
- Hemmeligheter ligger ikke i repoet. `.env` er ignorert, vi har `.env.example`, og vi søkte hele historikken (464 commits) etter nøkler og tokens.
- Promptloggene inneholdt ting som ikke skulle i repoet. Før vi la dem inn, fjernet vi blant annet Supabase-prosjekt-ID, en personlig Vercel-adresse og et sesjonstoken.
- KI fant ikke alle sikkerhetshull. Verken arkitekturen eller kodegjennomgangene fra KI oppdaget at tabellene manglet row level security, så Supabase sitt Data API kunne lese dem. Det var Supabase sin egen sikkerhetsrådgiver som varslet. En test viste at en rolle uten eierskap kunne lese alle radene i `account`. Vi slo på RLS for alle 18 tabeller og la inn en test som feiler hvis en ny tabell mangler det (PR #101).
- Risikoer vi er kjent med: innlogging har ingen grense for antall forsøk i v1 (dokumentert i README og `deferred-work.md`), og KI-verktøy ser koden i prosjektmappen.

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
- Arkitekturen ligger i tydelige mapper (`src/features/*`, `src/shared/*`) med lint-regler som håndhever grensene. Den samlede review-en fant duplisert tekst mellom klient og server (samlet i `text.ts`), men ingen død kode.
- Feil i KI-kode var vanskeligst å finne når den var logisk, ikke syntaktisk (samtidighet, grensetilfeller). Der hjalp bare tester og uavhengig review.
- KI gjentok seg selv på tvers av stories. Retrospektivene fant blant annet fire håndskrevne kopier av samme varselkomponent i Epic 2. Hver story ble bygget med god kontekst, men uten oversikt over hva tidligere stories allerede hadde laget. Det gjør vedlikehold dyrere over tid.
- Kjente begrensninger etter retrospektivene: innlogging og coachmeldinger har ingen felles grense for antall forsøk, regelen for neste uke når lengste løpetur senkes er ikke avgjort, skjermleseropplesningen av «Sett N logget» er ikke testet på ekte telefon, og live-scenarioene for coachen med ekte API-nøkkel er ikke dokumentert. Alle står i retrospektivene og i `deferred-work.md`.
- Om KI-koden er like forståelig som kode skrevet av mennesker, er vanskelig for oss å vurdere, siden vi ikke kan lese kode. Det er i seg selv et vedlikeholdsproblem: vi må stole på at tester, lint-regler og KI-gjennomganger fanger det vi ikke selv kan se.

### 6.2 Standarder og beste praksis
- KI fulgte ikke alltid beste praksis uten at vi ba om det. Eksempler: versjonene i arkitekturen (3.1), kildebruken for treningsvolumet (3.3), og en purity-regel som slapp gjennom `fs`, `http` og `Date.now()` (rettet i Story 1.1). KI foreslo også Better Auths innebygde `/delete-user`, som ikke passet med UX-dialogen for sletting, og den oppdaget ikke at tabellene i Supabase manglet row level security (se 5.5).
- Konsekvens: vi validerer KI-forslag mot dokumentasjon, registeret (`npm view`) og tester.

### 6.3 Fremtidig utvikling
- Vi tror mye mer kode vil bli generert gjennom såkalt «vibe-koding». Når volumet blir så stort og mange uten kodeerfaring lager programvare, tror vi kvaliteten vil lide. KI kan også ta snarveier i koden for å gi brukeren et raskt resultat, og feil er mye vanskeligere å rette når man ikke forstår koden.
- Pensumboken peker på det samme: «Research from Bain & Company found that "results haven't lived up to the hype," while a Fastly study revealed that over 95% of developers spent extra time fixing AI-generated code — potentially negating the initial productivity gains» (Pettersen & Rekdal, 2026). Vår erfaring med kodegjennomgangene (3.1 og 6.1) passer med dette.
- Derfor tror vi ferdighetene rundt koden blir viktigere: å formulere krav, teste, vurdere KI-forslag kritisk og ha fagkunnskap om det man lager (se 5.4). Vi vil anbefale andre å bruke en strukturert metode som BMAD i stedet for å vibe-kode.

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer
1. Styr KI med små, skrevne steg (brief → PRD → arkitektur → stories → spec per story). Da kan vi spore hvert stykke kode tilbake til et krav.
2. La ikke KI vurdere sitt eget arbeid alene. Uavhengige gjennomganger og tester fant feil KI selv ikke varslet om.
3. La reglene som må være riktige ligge i kode og ikke i modellen (planmotor, medisinsk filter).
4. Dokumenter avvisningene. Det er i dem vi viser at vi styrte KI.
5. Les kravene selv. KI gjør det den blir bedt om, ikke det vi tror den forstår av seg selv, slik vi erfarte med prompt-lagringen (se 2.4).

### 7.2 Hva ville dere gjort annerledes?
- Tekniske valg: Om arkitekturvalgene burde vært annerledes, er vanskelig for oss å ha en informert mening om. Det tekniske valget vi ville endret, er å sette opp automatisk prompt-lagring (hooken vi fikk på plass i desember) fra første dag.
- Bruk av KI: lese vurderingskriteriene (sensorveiledning og refleksjonsmal) selv og sette opp prompt-lagring fra dag én, i stedet for å anta at KI tar seg av det. Kjøre kodegjennomgang og retrospektiv rett etter hver epic, ikke samlet i desember. Da kunne lærdommene fra én epic ha forhindret de samme feilene i den neste, for eksempel komponenter som ble laget på nytt i hver story (se 6.1).
- Samarbeid og organisering: lese hverandres PR-er også mens vi bygde stories, slik vi gjorde med PRD-en i starten. Det var trolig der det var viktigst, både for å fange feil og for å vite hva de andre hadde bygget (se 2.2). Vi ville også startet tidligere. BMAD var så lett å følge at vi i etterpåklokskapens lys godt kunne prøvd oss fram på egen hånd etter tilbakemeldingen på PRD-en, selv om foreleseren ikke hadde kommet til de neste stegene ennå (se 3.2). Da hadde vi fått tid til å gjøre hver epic grundigere, med gjennomgang og retrospektiv før vi gikk videre, og kanskje rukket en versjon 2 av appen.

### 7.3 Anbefalinger
- Bruk en strukturert metode som BMAD, og skriv krav og spec før KI skriver kode.
- Bygg én story om gangen og følg med, i stedet for å la KI bygge alt på en gang.
- Be KI stille ett spørsmål om gangen, og be om forklaring på alternativene før du velger. Ikke velg anbefalingen bare fordi den er der.
- Sjekk versjoner, kilder og påstander selv, og kjør testene før du stoler på noe.
- Les kravene og vurderingskriteriene selv, og sett opp prompt-lagring fra første dag.
- Logg hvorfor du avviser eller retter KI-forslag mens det skjer, ikke i etterkant.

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
- Kilde: Pettersen, B.-I. & Rekdal, P. K. (2026). *Agentic Programming with Claude Code*.
- [SPØR: skjermbilder av appen?]

---

**Ordantall:** [fylles ut til slutt]

**Forventet lengde:** 3000-5000 ord
