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

Vi har laget **Flex PT**, en mobil-først webapp som fungerer som en digital personlig trener for styrke og løping, med en KI-coach. Brukeren oppgir mål, erfaring og antall økter i uka og får en ukeplan fra en regelmotor (reglene R1–R14 i PRD-en), ikke fra språkmodellen. Øktene logges sett for sett, og neste uke bygger på det som faktisk ble gjort. I Coach-fanen kan brukeren skrive fritt, for eksempel «jeg er borte torsdag til søndag». Coachen gjør meldingen om til et planforslag som motoren validerer, og brukeren godkjenner eller avviser det.

Hovedmålet var å løse et problem fra product briefen: faste treningsprogram tåler dårlig at uka endrer seg, og løping og styrke planlegges ofte i ulike apper. Vi ville vise at planen kan justeres gjennom samtale uten at KI-en bestemmer tallene. Modellen leverer bare ord, motoren avgjør hva som er trygt, og smerte og symptomer fanges i kode og får et fast svar som aldri går til modellen.

Appen er publisert på <https://flexpt.vercel.app/>. Alle fire epics er bygget, til sammen 26 stories, pluss Story 2.7b (vektveiledning ved nytt program) som kom ut av kodegjennomgangen av Epic 3. Glemt passord flyttet vi bevisst til versjon 2, fordi vi ikke ville kjøpe et avsenderdomene for e-post.

### 2.2 Arbeidsmetodikk

**Oppgavefordeling.** Hver story fikk egen branch, commits og pull request med story-ID i navnet (for eksempel `feat/story-2.1-ovelsesbibliotek`). Fordelingen var:
- Knut: epics og stories, sprint planning, Epic 1, kodegjennomgang av Epic 1 og 2, retrospektiver for alle fire epics, prosesstidslinjen og hooken som lagrer prompts automatisk.
- Caroline: PRD v1.1, arkitektur, Story 2.5–2.7 og Epic 3 og 4, manuell testplan, kodegjennomgang av Epic 4, repo-opprydding og raskere oppstart av demoen.
- Emilie: PRD-avklaringer og vedlegg, UX-dokumentene, publisering (Story 1.6), Story 2.1–2.4, kodegjennomgang av Epic 3, Story 2.7b, row level security i Supabase og demo-coachen.
- Sammen: den manuelle gjennomgangen av [testplanen](implementation-artifacts/manuell-testplan.md), der vi fordelte punktene mellom oss.

**Møter.** De første møtene var fysiske idémyldringer. Vi tok opp møtet, lot KI oppsummere diskusjonen til en konkret idé og justerte forslaget til det vi hadde sett for oss. Det ble product briefen. Deretter hadde vi faste møter på Teams hver søndag, og oftere i november og desember. I november begynte vi å fordele stories i stedet for å bygge sammen på én PC, fordi bygging med KI innebærer mye ventetid (se 3.2).

**Hvordan verktøyene fungerte.**
- *Git og GitHub* (667 commits fra 7. september til 9. desember, rundt 100 PR-er, CI med lint, typecheck, enhets- og E2E-tester på hver PR): Vi er vant til Google Docs, der alle ser endringene live. Det vanskeligste var å forstå om vi kunne jobbe samtidig, hva som skjer hvis man glemmer å pulle, og hvordan eget arbeid påvirker de andre. I VS Code var det vanskelig å se hvilken branch man stod på og hvor man skulle pushe. Vi lærte Git best ved å sitte sammen, fysisk og på Teams. Mens vi jobbet med PRD-en, leste vi hverandres PR-er før de ble godkjent. Det sluttet vi med da vi bygde stories, selv om det trolig var der det var viktigst (se 7.2). Branch og PR per story fungerte ellers godt: CI stoppet feil før de nådde `main`. Ved konflikter i felles dokumenter ble vi enige på Messenger før noen løste dem.
- *Teams og Messenger:* Teams brukte vi til skjermdeling, planlegging og avklaringer. Det var viktig for oss å være enige, særlig om brief og PRD, så de gjorde vi sammen. Messenger var for raske beskjeder mellom møtene.
- *BMAD og Claude Code:* Med BMAD var det lett å se hvor i prosessen vi var og fortsette der en annen hadde sluttet, og `bmad-help` viste raskt hva de andre hadde gjort. Claude Code brukte vi gjennom hele prosessen, både til å pushe til GitHub og til å forklare det vi var usikre på. Det ble vårt viktigste læringsverktøy.
- *Vercel:* Vi hadde uten å vite det to Vercel-prosjekter koblet til samme repo, så publiseringen feilet gang på gang. Vi fant det ekstra prosjektet og slettet det, og etter det var publiseringen grønn.

**Bruk av KI.** Claude Code, styrt av BMAD-skillene fra product brief til `bmad-build`, `bmad-code-review` og `bmad-retrospective`. Etter hver økt skrev vi en sesjonslogg i `.logs/<bruker>/` med oppgave, plan, resultat, åpne punkter og en seksjon «KI-forslag vi avviste, rettet eller presiserte». [Prosesstidslinjen](implementation-artifacts/process-timeline.md) viser arbeidet uke for uke.

### 2.3 Teknologi og verktøy

- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS 4
- Backend: Next.js Server Actions med Zod, ren planmotor i `src/shared/engine`, Better Auth
- Database: PostgreSQL 18 med Drizzle ORM (Docker lokalt, Supabase publisert)
- KI-verktøy: Claude Code. Coachen bruker Anthropic SDK (Claude Haiku 5.5) og har en demomodus som kjører uten API-nøkkel
- Andre verktøy: VS Code, BMAD, Impeccable, Vercel, GitHub Actions, Vitest, Playwright med axe-core, ESLint

### 2.4 Utviklingsfaser

**Fase 1: Planlegging** (september–november)
- Product brief (17.09) og lærertilbakemelding, research på treningsregler som ga R1–R14, og PRD fra v0.1 til v1.7 med endringslogg og egen seksjon om avvik.
- UX (DESIGN.md, EXPERIENCE.md, mockups), arkitektur med 19 begrunnede beslutninger, 4 epics og 26 stories med Given/When/Then, og sprint planning.
- KI-bruk: ett BMAD-steg og ofte ett spørsmål om gangen. Endringer fra UX gikk gjennom `bmad-correct-course`.
- **Om lagring av prompts (ærlig status):** Vi antok at sesjonsloggene var nok, men de var referater i tredje person. Da vi så malen for refleksjonsrapporten 30. november, oppdaget vi kravet om ordrette prompts. Knut la da en «Prompts»-seksjon inn i `sesjonslogg`-skillen (PR #72). Promptene fra før hentet hver av oss ut fra Claude Codes lokale transkripsjoner, med hemmeligheter fjernet ([Emilie](../.logs/emilie-tingstad/promptlogg.md), [Caroline](../.logs/caroline-grundekjon/promptlogg.md), [Knut](../.logs/knut-aardal/promptlogg.md)). Nå lagrer en hook hver prompt automatisk. Eksempler på styring står i KI-styringsfilene for [Emilie](implementation-artifacts/ki-styring-emilie.md), [Caroline](implementation-artifacts/ki-styring-caroline.md) og [Knut](implementation-artifacts/ki-styring-knut.md).

**Fase 2: Utvikling** (november)
- Én branch og PR per story, Epic 1 → 4. Hver story startet med en spec og endte med en kodegjennomgang der funnene ble sortert. CI kom tidlig, og appen ble publisert i Story 1.6.
- Etter Epic 4 gjorde vi en samlet gjennomgang av Epic 4 og et søk etter hemmeligheter i hele historikken.
- KI-bruk: `bmad-build` skrev kode og tester ut fra specen. Vi leste diffene, kjørte testene og tok stilling til hvert funn.

**Fase 3: Kvalitetssikring og dokumentasjon** (desember)
- Kodegjennomgang av Epic 1–3, delt i mindre deler. Hvert funn ble etterprøvd i koden, og flertallet ble avvist med begrunnelse (34 av 42 i Epic 1). Rettelsene kom som små commits, de fleste med en ny test.
- Retrospektiv for alle fire epics. Alle fikk dommen «godkjent med åpne punkter» (se 6.1).
- Endringer som kom ut av dette: Story 2.7b, row level security (PR #101), flere formuleringer i demo-coachen og raskere demo-oppstart.
- Manuell testing av det automatiske tester ikke fanger: ekte telefon, skjermleser, ukeskifte og live-coach.
- KI-bruk: KI gjennomgikk sin egen kode med flere uavhengige lag, og vi bestemte hva som skulle rettes. Rapporten ble skrevet ved at Claude fylte inn det som kunne belegges i repoet og spurte oss om resten.

---

## 3. Utfordringer og løsninger

### 3.1 Tekniske utfordringer

**Utfordring 1: Arkitekturen pekte på en versjon verktøykjeden ikke støttet**
- Problem: Arkitekturen (laget med KI) la TypeScript 7.0 til grunn, men `npm view` viste at lint-verktøyene bare støtter TypeScript under 6.1.
- Løsning: Knut valgte TypeScript 6.0.3 og oppdaterte arkitekturen med begrunnelse.
- KI sin rolle: KI skrev feilen inn i planen, men fant den da den fikk i oppdrag å sjekke versjonene. Versjoner i et KI-generert dokument må verifiseres.

**Utfordring 2: Samtidighet og dobbeltklikk**
- Problem: To trykk eller to faner kunne gi duplikater eller to nye planversjoner.
- Løsning: Unike nøkler, `UPDATE … WHERE … IS NULL`, låsing i én transaksjon og integrasjonstester, for eksempel at seks samtidige besøk gir én ny uke.
- KI sin rolle: Dette stod som akseptansekriterier, så KI bygde løsningene og testene. Review-lagene fant likevel hull (se utfordring 3).

**Utfordring 3: Feil som bare kodegjennomgangen fant**
- Problem: I Epic 4 fant fire uavhengige KI-gjennomganger 33 funn. En coachmelding kunne bli stående som `pending` for alltid, en redusert løpetur ble redusert på nytt fra et allerede redusert tall, og ordlistene for smerte ga falske treff («skadefri») og bommet på «vondt i knærne».
- Løsning: Vi etterprøvde hvert funn. 14 ble rettet, 14 avvist med begrunnelse, 3 utsatt og 2 avgjort av teamet.
- KI sin rolle: KI skrev feilene og fant dem, men først da vi ba om uavhengige gjennomganger.

### 3.2 Samarbeidsutfordringer

**Git var nytt for alle** (se 2.2). Noen PR-er måtte vente på hverandre, en PRD-rettelse kolliderte med en annen, og PR #81 havnet i en gammel branch fordi den var stablet på en annen PR. Den løste vi med en ny PR mot `main` (#82) før vi gikk videre.

**Vi ventet på forelesningene før vi tok i bruk BMAD.** Ingen av oss har teknisk bakgrunn, så vi ventet på veiledning i stedet for å prøve rammeverket selv. Det gjorde at mye havnet i november, og perioden ble mer stressende enn planlagt. Vi løste det med hyppigere møter og ved å fordele oppgavene. Den første byggingen gjorde vi sammen. Deretter bygde vi én story om gangen i stedet for å la KI bygge mange med goal-kommandoen, fordi vi ville følge metoden, lære og se utviklingen underveis. Det gjorde det naturlig å fordele stories. Ulempen var at vi stadig traff token-grensene, og det gjorde byggingen tidkrevende.

**Tidspress og fulltidsjobb.** Vi er alle i fulltidsjobb, så utenom søndagsmøtene jobbet vi hver for oss etter jobb. Vi var redde for ikke å bli ferdige og ikke rekke å teste nok, så Claude gjorde mer av byggingen enn vi hadde tenkt (se 4.2). Prisen for parallelt arbeid var at PRD, epics og sporbarhetsmatrisen måtte holdes i synk mellom branches.

### 3.3 KI-spesifikke utfordringer

- **Valg vi ikke delte.** Claude anbefalte SQLite og Turso, Neon og Opus som coach. Vi valgte PostgreSQL, Supabase og Haiku. Claude ville regne et sett som gjennomført først når alle repetisjoner var tatt. Vi valgte minst én repetisjon. Claude oppga ACSM 2009 som kilde for noe kilden ikke dekker, så vi merket det som teamets eget valg.
- **For mye på en gang.** Claude samlet sju spørsmål i én melding og startet arkitekturen før PRD-en var oppdatert. Vi ba om ett spørsmål om gangen og PRD først.
- **KI gjorde mer i Git enn vi ba om.** Claude pushet den lokale BMAD-installasjonen da bare briefen skulle pushes, la PRD-endringer rett på `main`, laget og pushet en PR ingen hadde bedt om (#43), og prøvde å merge PR #7 uten review. Vi stoppet det og fikk det rettet hver gang («hvorfor har du pushet noe?»).
- **KI sjekket ikke at arbeidet var ferdig.** Claude avsluttet mens CI på PR #56 kjørte, og CI var rød. Etter «du må følge med på CI» ventet vi på grønn CI før hver merge.
- **Tester som ikke testet det de lovet.** En test av «selvrapportert lengste tur» testet en reserveverdi som aldri slår til, og en akseptansetest bygde på et spesialtilfelle de ekte dataene aldri gir. Begge ble funnet i kodegjennomgangen og skrevet om.

Vi lot ikke KI godkjenne sitt eget arbeid. Vi brukte uavhengige gjennomganger, kjørte tester mot påstander og dokumenterte hver avgjørelse i sesjonsloggene og KI-styringsfilene.

---

## 4. Kritisk vurdering av KI sin påvirkning

### 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:**
- Det meste av byggingen ble gjort på under en uke (Epic 2–4, 26.–29. november). Med vår programmeringskompetanse hadde vi aldri klart det selv.
- Raskest gikk repetitivt arbeid: oppsett, validering, integrasjons- og tilgjengelighetstester og sporbarhetsmatrisen.

**Læring og forståelse:**
- BMAD deler prosessen i adskilte steg, så man kan justere én feature om gangen. Metoden var akademisk og enkel å følge, og den gjorde at vi forsto prosessen godt nok til å ta stilling til spørsmålene underveis, selv uten å forstå alt det tekniske.
- Party Mode var gøy. Når agentene diskuterte med hverandre, fikk vi se appen fra ulike perspektiver, for eksempel UX og arkitektur.
- Vi lærte om API-nøkler, Vercel, Supabase, GitHub og VS Code, og om treningsregler, fordi vi måtte lese forskningen for å kunne avvise Claudes kildebruk.

**Kvalitet på koden:**
- KI viste oss hvor premissene våre motsa hverandre og hvor det var hull i PRD-en. Et eksempel er økter som startes men aldri fullføres, som ble til regelen om automatisk fullføring ved midnatt.
- KI forbedret designet når vi utfordret det. Knut spurte om ukemalen (R4) kunne overlates til coachen. KI begrunnet hvorfor den må ligge i kode, der den kan testes og valideres, og regelen ble beholdt, men forenklet.
- Noen ganger gikk det for langt, og KI problematiserte svært usannsynlige situasjoner. Det tok tid, men gjorde appen mer robust.
- Tester og tilgjengelighet kom med fra første story. Uten KI hadde vi neppe skrevet like mange tester.

### 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:**
- KI skrev feil som så riktige ut (se 3.1 og 3.3), og de ble funnet gjennom gjennomgang, ikke fordi KI varslet om dem.
- Gjennomgangene ga også mye støy. I Epic 1 ble 34 av 42 funn avvist etter at vi hadde etterprøvd dem.
- Kontekstvinduet har en grense, tokenbruken må følges med på, og kvaliteten i en lang chat blir dårligere. Da bør man starte en ny økt.

**Avhengighet og forståelse:**
- Vi lærte ikke å programmere, og hvis KI svikter, kan vi ikke fikse problemene selv. Vi er avhengige av KI for å forstå koden og videreutvikle appen. Samtidig mener vi det er litt av poenget med faget: vi har fått nok teknisk forståelse til å se hva som gjøres, selv om vi ikke kan skrive det selv.
- Under tidspresset i november lot vi Claude gjøre mer enn vi hadde tenkt. Vi ville vært mer delaktige for å lære, men valgte framdrift.

**Kreativitet og problemløsning:**
- Vi valgte ikke alltid KI sitt forslag, men leste alternativene og diskuterte dem. Ved tekniske valg endte vi likevel ofte med anbefalingen, særlig når vi ikke kjente forskjellene. Det er en fallgruve at Claude alltid har en anbefaling. Vi motvirket det ved å be om forklaring først: «Hva anbefaler du? jeg forstår ikke helt pros and cons ved disse to valgene».
- Der vi hadde egen kunnskap, overstyrte vi KI. Knut byttet ut fire av KI-ens progresjonsregler, Emilie gjorde hjemmeøktene om til kroppsvektøvelser og justerte vanskelighetsgradene, og vi avviste fem nye designretninger fra Impeccable.
- KI har ikke begrenset kreativiteten vår, selv om den til tider prøvde å få oss bort fra det vi ønsket, som konfetti i appen. Der holdt vi fast.

### 4.3 Sammenligning: Med og uten KI

- Uten KI måtte vi lært backend, frontend og programmeringsspråkene, og gjort alle BMAD-stegene selv. Det tilsvarer omtrent en bachelor i programmering, så vi hadde ikke klart å lage en fullstendig app.
- Selv om vi hadde kunnet alt dette, ville det trolig blitt flere feil vi ikke hadde forutsett. KI hjalp oss å tette hull og fant regler som motsa hverandre.
- Noe ville likevel vært lettere uten KI: vi hadde forstått all koden vi leverte, sluppet lange diskusjoner om usannsynlige tilfeller, og sluppet ventetiden og token-grensene.

### 4.4 Samlet vurdering

For oss var KI helt nødvendig, og en nyttig og morsom samarbeidspartner. Vi føler at vi har kommet langt forbi «vibe-koding» og blitt kjent med hva som skjer under panseret i en app. KI ble likevel bare en netto fordel fordi vi styrte den med planleggingsdokumenter, en spec per story, tester og uavhengig gjennomgang. Den viktigste lærdommen er at KI gjør det den blir bedt om, ikke det vi tror den forstår av seg selv. Krav, tester og gjennomgang må vi stå for selv.

---

## 5. Etiske implikasjoner

### 5.1 Ansvar og eierskap
- Vi mener vi eier koden. Ideene, kravene og valgene er våre. Vi hadde ikke klart å skrive koden uten Claude, men Claude hadde heller ikke kunnet lage denne appen uten oss. Begge parter var nødvendige, men ansvaret ligger hos oss. Vi sikret kvaliteten med tester, CI og gjennomgang.
- Appen gir treningsråd, så kjørereglene ligger i kode: smerte får et fast svar som aldri går til modellen, og planen kan bare endres gjennom regelmotoren.
- KI påpekte at noen av motivasjonssitatene i appen, som «Done is better than perfect», er kjente uttrykk. De kan ikke knyttes til bestemte personer, så vi så ikke på opphavsrett som et problem og beholdt dem.

### 5.2 Transparens
- Vi dokumenterte KI-bidraget med sesjonslogger, promptlogger, `Co-Authored-By` på commits og merket «Generated with Claude Code» på PR-er.
- Dokumentasjonen ble ikke endret i etterkant. Da Claude foreslo å legge promptene inn i de gamle loggene, sa Emilie: «Vi vil ikke at sensor skal tro vi har endret noe på sesjonsloggene.» Da loggene ble samlet, krevde Knut at de bare ble flyttet: «Jeg ønsker ikke at selve loggene blir redigert.»
- Å skjule KI-bruk er en risiko for troverdigheten. Vet mottakeren at mye er laget med KI, forventer de ikke at avsenderen kan stå inne for hver detalj. Blir arbeidet presentert som eget, forventer de at avsenderen kan forklare alt. Det er svært uheldig ikke å kunne forklare et svar fordi KI laget det, og verre hvis KI-bruken var skjult. Slik fungerer det i jobbene våre, og det samme gjelder på studiet.

### 5.3 Påvirkning på læring og kompetanse
- Vi lærte ikke å skrive eller lese kode (se 4.2). Til gjengjeld lærte vi mye om testing, både automatisk og manuell, og vi forstår hva man tester og hvorfor. Vi lærte BMAD, prosessen fra idé til ferdig produkt og rollene i et utviklingsteam. Balansen for oss ble å forstå og styre prosessen, selv om vi ikke kan programmere den selv.

### 5.4 Arbeidsmarkedet
- Vi jobber som konsulenter og analytikere og ser allerede hvor mye mer produktive vi blir. En verdivurdering som før tok tre arbeidsdager, kan nå lages på én til to timer.
- Kritisk tenkning, fagkunnskap og evnen til å bruke KI effektivt blir viktigere. Oppgaver nyutdannede typisk har gjort, som å finpusse presentasjoner, blir mindre viktige.
- Når KI tar over mange oppgaver, tror vi kommunikasjon, endringsledelse og motivasjon blir enda viktigere.

### 5.5 Datasikkerhet og personvern
- Vi delte kode, dokumenter og fiktive testprofiler med Claude Code, ingen personopplysninger fra ekte brukere.
- Vi valgte bevisst å ikke be om navn, vekt, høyde eller fødselsdato. Registreringen ber bare om e-post og passord. Det ville vi ikke gjort annerledes.
- Appen sender bare meldingen, ukeplanen og fem treningsfelt til språkmodellen, aldri e-post, notater eller historikk. En test sjekker feltene.
- Hemmeligheter ligger ikke i repoet, og vi søkte hele historikken etter nøkler. Fra promptloggene fjernet vi blant annet Supabase-prosjekt-ID, en personlig Vercel-adresse og et sesjonstoken.
- KI fant ikke alle sikkerhetshull. Verken arkitekturen eller KI-gjennomgangene oppdaget at tabellene manglet row level security, så Supabase sitt Data API kunne lese dem. Supabase sin egen sikkerhetsrådgiver varslet. Vi slo på RLS for alle 18 tabeller og la inn en test som feiler hvis en ny tabell mangler det (PR #101).
- Kjent risiko: innlogging har ingen grense for antall forsøk i versjon 1.

---

## 6. Teknologiske implikasjoner

### 6.1 Kodekvalitet og vedlikehold
- Koden ligger i tydelige mapper med lint-regler som håndhever grensene. Logiske feil (samtidighet, grensetilfeller) var vanskeligst å finne, og der hjalp bare tester og uavhengig gjennomgang.
- KI gjentok seg selv på tvers av stories. Retrospektivene fant fire håndskrevne kopier av samme varselkomponent i Epic 2. Hver story fikk god kontekst, men ikke oversikt over hva tidligere stories hadde laget, og det gjør vedlikehold dyrere.
- Kjente begrensninger etter retrospektivene: ingen felles grense for antall forsøk på innlogging og coachmeldinger, en uavklart regel for lengste løpetur, skjermleser er ikke testet på ekte telefon, og live-scenarioene for coachen er ikke dokumentert.
- Om KI-koden er like forståelig som kode skrevet av mennesker, kan vi ikke vurdere, siden vi ikke leser kode. Det er i seg selv et vedlikeholdsproblem: vi må stole på at tester og gjennomganger fanger det vi ikke ser.

### 6.2 Standarder og beste praksis
- KI fulgte ikke alltid beste praksis: utdatert TypeScript-versjon (3.1), feil kildebruk (3.3), en purity-regel som slapp gjennom `fs` og `Date.now()`, Better Auths `/delete-user` som ikke passet UX-dialogen, og manglende row level security (5.5).
- Derfor validerer vi KI-forslag mot dokumentasjon, registeret og tester.

### 6.3 Fremtidig utvikling
- Vi tror mye mer kode vil bli laget gjennom «vibe-koding». Når volumet blir stort og mange mangler kodeerfaring, tror vi kvaliteten vil lide. KI kan ta snarveier for å gi et raskt resultat, og feil er mye vanskeligere å rette når man ikke forstår koden.
- Pensumboken peker på det samme: «Research from Bain & Company found that "results haven't lived up to the hype," while a Fastly study revealed that over 95% of developers spent extra time fixing AI-generated code — potentially negating the initial productivity gains» (Pettersen & Rekdal, 2026). Erfaringen vår fra kodegjennomgangene passer med dette.
- Ferdighetene rundt koden blir derfor viktigere: å formulere krav, teste, vurdere KI kritisk og ha fagkunnskap. Vi anbefaler en strukturert metode som BMAD framfor vibe-koding.

---

## 7. Konklusjon og læring

### 7.1 Viktigste lærdommer
1. Styr KI med små, skrevne steg fra brief til spec per story, så hver kodebit kan spores til et krav.
2. La ikke KI vurdere sitt eget arbeid alene. Uavhengige gjennomganger og tester fant feil KI ikke varslet om.
3. La reglene som må være riktige ligge i kode, ikke i modellen.
4. Dokumenter avvisningene. Det er der vi viser at vi styrte KI.
5. Les kravene selv. KI gjør det den blir bedt om, ikke det vi tror den forstår, slik vi erfarte med prompt-lagringen.

### 7.2 Hva ville dere gjort annerledes?
- Tekniske valg: Om arkitekturvalgene burde vært annerledes, er vanskelig for oss å ha en informert mening om. Det vi ville endret, er å lese vurderingskriteriene selv og sette opp automatisk prompt-lagring fra første dag.
- Bruk av KI: Kjøre kodegjennomgang og retrospektiv rett etter hver epic, ikke samlet i desember, så lærdommene fra én epic kunne forhindret samme feil i den neste (se 6.1).
- Samarbeid og organisering: Lese hverandres PR-er også mens vi bygde stories, slik vi gjorde med PRD-en. Vi ville også startet tidligere. BMAD var så lett å følge at vi i etterpåklokskapens lys kunne prøvd oss fram på egen hånd etter tilbakemeldingen på PRD-en, selv om foreleseren ikke hadde kommet dit ennå. Da hadde vi fått tid til å gjøre hver epic grundigere, og kanskje rukket en versjon 2 av appen.

### 7.3 Anbefalinger
- Bruk en strukturert metode som BMAD, skriv krav og spec før KI skriver kode, og bygg én story om gangen.
- Be KI stille ett spørsmål om gangen og forklare alternativene. Ikke velg anbefalingen bare fordi den er der.
- Sjekk versjoner, kilder og påstander selv, og kjør testene før du stoler på noe.
- Les vurderingskriteriene selv, og logg prompts og avvisninger fra første dag.

### 7.4 Personlig refleksjon (individuelt)

**Knut Aardal:**
Det har vært veldig nyttig å lære å bygge noe robust med KI. Gjennom tidligere enklere forsøk på vibekoding som jeg har forsøkt meg på har jeg opplevd hvordan man forsøker å rette på en ting, men ender opp med at mange andre områder plutselig endres også.

Det har også vært interessant å lære om svakhetene ved KI knyttet til context rot og kontekstvinduets begrensninger som jeg ikke hadde kjennskap til fra før.

Videre vil jeg se tilbake på viktigheten av å bruke nok tid på å utarbeide en grundig product brief og PRD-fil. Jeg synes vi klarte å være tålmodige med å investere nok tid i PRD-en slik at vi ikke hadde behov for å løse mange løse tråder etter at koden var kjørt. Det var riktignok fascinerende å se under utarbeidelsen av PRD-en hvordan vi trodde vi hadde laget robuste regler, men ble gang på gang arrestert av KI-en for logiske brister og scenarioer vi ikke hadde tenkt på. Hvis vi ikke hadde brukt KI til dette arbeidet vil jeg se for meg at vi først ville ha oppdaget flere av disse logiske bristene under testingen av den ferdige løsningen, og dermed å måtte bruke mye tid på feilretting etter at appen var laget.

Andre ting som tok litt tid å lære for meg som ikke har noen tidligere erfaring med bruk av git, github eller vs code var hvordan man skulle bruke brancher, committe, pulle og pushe.

**Caroline Boman Grundekjøn:**
Da jeg startet kurset i august, hadde jeg allerede brukt både Claude og ChatGPT lenge i jobben som M&A-analytiker. Der lagde jeg bl.a. egne skills for verdivurderinger, og brukte verktøyene til å forbedre salgspresentasjoner. Det fungerte bra for avgrensede oppgaver, men jeg manglet en metode for større prosjekter. Ba jeg KI-en rette formlene i kolonne A og C, hendte det at den «rettet» mange andre formler også, uten at jeg forstod hvorfor.

Gjennom «Programmering med KI» har jeg lært å bruke verktøyene mer metodisk. BMAD-metoden har lært meg viktigheten av å jobbe i «siloer», fra product brief og PRD til arkitektur og små stories, og så binde det sammen slik at jeg kan endre deler av funksjonaliteten uten at det påvirker alt det andre. Jeg har også lært hvor mye det betyr å gi KI-en riktig kontekst, for eksempel gjennom en CLAUDE.md-fil, og å logge promptene underveis.

Det som overrasket meg mest, var hvor lite av tiden som gikk med til selve koden. Jobben vår handlet mer om å beskrive hva vi ville ha og ta beslutninger KI-en ikke kunne ta. Så lenge vi fulgte metoden, trengte vi ikke skrive koden selv. Men vi lærte også viktigheten av å teste koden, fordi vi oppdaget flere feil underveis, blant annet at coachen tolket «Jeg har vært skadefri lenge» som en skade.

GitHub har også vært nyttig å lære. Nå kan jeg sammen med teamet mitt på jobb bygge apper og modeller der alle har oversikt over hvor vi er i prosessen.

Å lage et eget produkt fra bunnen av, der jeg har tatt i bruk det vi har lært i timene, har gitt meg et mye større læringsutbytte enn en skriftlig eksamen ville gjort.

**Emilie Tingstad:**
Jeg har lenge vært nysgjerrig på programmering og KI, men hadde lite erfaring med det tidligere annet enn å bruke KI som en chatbot. Målet mitt med faget var å forstå hvordan app-programmering fungerer og tilegne meg kunnskapen til å lage en egen app.

Det viktigste jeg lærte er hva en app faktisk består av, og hvor mye logikk og vurderinger som ligger bak den. Det var langt flere fallgruver enn jeg trodde, særlig i å få instruksene til ikke å si imot hverandre. Reglene vi lagde i starten kom fort i konflikt med funksjoner vi ønsket oss, uten at vi tenkte over dette selv. KI-en var god til å oppdage og løse slike motsetninger, og uten den tror jeg vi hadde gjort mange feil.

I starten fulgte vi ofte KI-ens anbefaling, men underveis ble jeg tryggere på å si imot. KI-en vet mye og gir mange gode anbefalinger, men vi forsto appens behov best og begynte oftere å avvise anbefalingene og heller skrive egne alternativer. Forståelsen min vokste raskt fordi KI-en «dekodet» det tekniske og hjalp meg å forstå prosessene og hva som skjedde i hvert steg. Likevel kan jeg ikke si at jeg har forståelse for selve koden, da jeg ikke ville klart å rette en feil alene. Jeg føler uansett at jeg har oppnådd målet mitt med faget.

Faget åpnet øynene mine for mer av hva KI kan i dag. Jeg bruker nå KI-agenter både på jobb og privat, og har laget småapper med Claude som erstatter apper jeg betalte for. Jeg vil fortsette å utvikle disse ferdighetene og lage flere apper i fremtiden med BMAD-rammeverket.

---

## 8. Vedlegg

- GitHub: <https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad> · Publisert app: <https://flexpt.vercel.app/>
- Planlegging: [brief](planning-artifacts/briefs/brief-flex-pt-2026-09-17/brief.md), [PRD](planning-artifacts/prd-flex-pt.md), [arkitektur](planning-artifacts/architecture/architecture-G83-aardal-grundekjon-tingstad-2026-11-16/ARCHITECTURE-SPINE.md), [UX](planning-artifacts/ux-designs/ux-G83-aardal-grundekjon-tingstad-2026-11-09/), [epics](planning-artifacts/epics.md)
- Kodegjennomganger: [Epic 1](implementation-artifacts/code-review-epic-1.md), [Epic 2](implementation-artifacts/code-review-epic-2.md), [Epic 3](implementation-artifacts/code-review-epic-3.md), [Epic 4](implementation-artifacts/code-review-epic-4.md)
- Retrospektiver: [Epic 1](implementation-artifacts/epic-1-retro-2026-12-05.md), [Epic 2](implementation-artifacts/epic-2-retro-2026-12-06.md), [Epic 3](implementation-artifacts/epic-3-retro-2026-12-06.md), [Epic 4](implementation-artifacts/epic-4-retro-2026-12-06.md)
- Kvalitetssikring: [manuell testplan](implementation-artifacts/manuell-testplan.md), [repo-hygiene](implementation-artifacts/repo-hygiene-2026-11-29.md), [sporbarhet mot sensorveiledningen](sensorveiledning-sporbarhet.md)
- KI-styring og prompts: [Emilie](implementation-artifacts/ki-styring-emilie.md), [Caroline](implementation-artifacts/ki-styring-caroline.md), [Knut](implementation-artifacts/ki-styring-knut.md), promptlogger og sesjonslogger i `.logs/`
- Kilde: Pettersen, B.-I. & Rekdal, P. K. (2026). *Agentic Programming with Claude Code*.
- Skjermbilder av appen fra den manuelle testingen: [tests/manual-testing/](../tests/manual-testing/) (se [testskjemaet](../tests/manual-testing/testskjema.md) for hva hvert bilde viser)

---

**Ordantall:** [fylles ut til slutt]

**Forventet lengde:** 3000-5000 ord
