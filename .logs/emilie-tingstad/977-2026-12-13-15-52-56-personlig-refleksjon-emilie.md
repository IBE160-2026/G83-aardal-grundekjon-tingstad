# Personlig refleksjon Emilie

## 2026-12-13 kl. 15:52 — Emilie Tingstad

### Oppgave
Hente siste endringer, rydde opp i en slettet branch, og skrive Emilies del av 7.4 «Personlig refleksjon» i refleksjonsrapporten. Emilie ga tankene sine ustrukturert og ba KI strukturere dem innenfor ca. 250 ord.

### Prompts
> git pull

> slett den gamle branchen og flytt meg over til main

> git pull

> Jeg tenkte å jobbe videre med refleksjonsrapporten nå, og jobbe med den personlige refleksjonen på slutten.

> Jeg kommer til å komme med alle tankene mine litt ustrukturert, så kan du gjerne hjelpe meg med å strukturere dem. I tillegg må vi holde oss innenfor ca. 250 ord, så oppgaven ikke blir for lang. 
>
> Mitt forhold til programmering og KI før jeg startet med faget her var at jeg var veldig nygjerrig og hadde en stor interesse for å lære mer. Jeg tok et grunnkurs i informatikk i 2019 for å lære meg litt basic python, men har ikke jobbet videre med det siden og har derfor mistet det mye, men jeg syns det er veldig kult og har angret på at jeg ikke tok det videre. Jeg har en master i økonomi og jobber i grensesnittet mellom teknologi og business på jobb som konsulent i endringsledelse for et IT-konsulentselskap, så jeg ønsket å utvikle min teknologiske forståelse for å også forstå mer av det de tekniske på prosjektet mitt jobber med. 
>
> KI har jeg hatt et forhold til siden ChatGPT ble mer populært i 2022. Jeg har dermed fulgt utviklingen til en viss grad, og sett hvor mye bedre det har blitt, men jeg har ikke klart å følge helt med i det siste mens utviklingen har vært så stor. F.eks. hadde jeg aldir brukt claude code før dette faget. Dette faget åpnet øyene mine for alt man faktisk kan gjøre med AI nå, og jeg har startet å leke meg mer med bruk av AI agenter i arbeidet mitt og til privat bruk, i tillegg til å lage kule artifacts med claude som har erstattet flere apper jeg tidligere har betalt for. Der har jeg hovedsakelig vibe kodet, men dette faget har gjort at jeg skjønner så mye mer av hva som faktisk skjer når man skal lage en app, og hva en app består av og hvor mye logikk og vurderinger man gjerne må gjøre. Det er mange flere fallgruver, spesielt i logikken og for at ting ikke skal si i mot hverandre, enn jeg trudde før vi startet. Dette er også noe av det viktigste jeg lærte, altså hvor mange ting man må tenke på for at det man har gitt instrukser om ikke skal si i mot hverandre. Vi lagde jo en del regler og slikt i starten, men reglene sa fort i mot noe av funksjonen vi så for oss, og når vi vurderte annen funksjon så gikk det også ofte mot reglene. Dette var KIen veldig god til å hjelpe oss å manøvrere og også å oppdage, og her tror jeg fort det kunne blitt mye human error om vi ikke hadde hatt denne hjelpen.
>
> Jeg ble også mer selvsikker i løpet av faget til å ikke velge de anbefalte valgene til KIen men heller tenke kritisk og på hva vi visste at vi ønsket fra appen. Vi startet å stille mer spørsmål til alternativene eller å droppe alternativene de kom med og heller skrive våre egne. KIen vet veldig mye og mange gode anbefalinger, men det var viktig for oss å prøve å forstå anbefalingene bedre og forklare KIen hva vi egentlig ønsket og sikre at man valgte et alternativ som passet det. Jeg føler at forståelsen vokste gjennom faget og selv om jeg fremdeles ikke kan å programmere ordentlig og det er mye tekniske ting man får opp som vi ikke forstår alene, så hjelper KIen oss å forstå og "dekodere" det tekniske. Jeg vil altså si at den har hjulpet oss å lære og forklare ting på en enklere måte, men at jeg fortsatt ikke kan si at jeg forstår koden inn og ut, og jeg hadde nok ikke klart å feilrette den uten claude. Det var likevel ikke målet mitt med faget å klare å programmere noe helt selv, men heller å lære meg å lage en app, selv om dette er med hjelp av KI. 
>
> Jeg har lyst til å videreutvikle disse ferdighetene videre og fortsette å lage apper.

> Jeg synes dette ser greit ut. Setningene er ikke de beste, litt korte og rare, men det er for for å holde ordmengden nede.

> Jeg lurer på om vi skal korte ned noe på det med hva jeg jobber som og slikt, da det ikke er like viktig og heller fokusere mer på hva jeg har lært og utbytte av faget.

> Jeg synes måten du skriver på er litt unaturlig. Jeg gjorde det om. Hva syns du om dette?
>
> […egen omskrevet versjon av refleksjonen, ca. 258 ord, som ble lagt inn med fire små rettelser — se Resultat.]

> ja, legg den inn med rettelsene

> Fint, Carline har sendt meg sin del, den er her:
>
> […Carolines personlige refleksjon, ca. 274 ord, lagt inn ordrett i rapporten.]

> Her er Knut sin del:
>
> […Knuts personlige refleksjon, ca. 229 ord, lagt inn ordrett i rapporten.]

> ja, rett de små feilene i Knut sin del. Send meg deretter på nytt det som gjenstår en og en så kan jeg vurdere det

> Ja, det er et godt poeng. Hva er kravene fra faglærer og sensorveiledning om skjermbilder av appen? Er det nok med det fra den manuelle testingen eller burde vi ha mer?

> ja, legg inn alternativ A, så legger vi inn de manglende skjermbildene der også.

> ja, fjern den nå. Hvor mange ord er totalt rapporten da? [om statusboksen]

> ja, legg inn ordtallet og fjern linjen

### Plan
- `git pull` feilet fordi `docs/logg-supabase-migrering` var merget og slettet på GitHub. Stashet promptlogg.md, byttet til `main`, pullet (57 commits) og la tilbake endringen.
- Slettet den lokale branchen `docs/logg-supabase-migrering` (`git branch -d`, alt var i `main`).
- Hentet fram Emilies episoder fra [ki-styring-emilie.md](../../.docs/implementation-artifacts/ki-styring-emilie.md) og ga spørsmål til refleksjonen. Kapittel 1–7 var på ca. 3800 ord, så det var plass til ca. 300–400 ord per person.
- Strukturerte Emilies tanker i fire avsnitt (bakgrunn, viktigste lærdom, kritisk KI-bruk, videre), ca. 255 ord. Innhold og formuleringer er Emilies, bare kortet ned og rettet for skrivefeil.

### KI-forslag vi avviste, rettet eller presiserte
- **Presisert:** KI foreslo 300–400 ord per person ut fra ordtaket på 5000. Emilie satte rammen til ca. 250 ord «så oppgaven ikke blir for lang».
- **Avvist:** KI foreslo å legge til et konkret eksempel (R13-vektveiledningen, alternativ C) og en halv setning som balanserer påstanden om at KI fant motsetningene. Emilie godtok teksten uten disse, og valgte bevisst korte setninger for å holde ordtallet nede.
- **Rettet:** Emilie ba om å korte ned det om jobb og utdanning og heller fokusere på læring og utbytte. KI-ens nye versjon syntes hun var «litt unaturlig», så hun skrev hele refleksjonen om selv. Hun la til målet med faget, at hun nådde det, utviklingen fra å følge KI-ens anbefalinger til å si imot, og BMAD videre. KI foreslo fire små rettelser, som hun godtok: «mye feilhåndtering» → «mange feil» (feilhåndtering er et fagbegrep), «KIens» → «KI-ens», «feilrette en feilmelding» → «rette en feil», og et dobbelt mellomrom.

### Resultat
- `.docs/reflection-report.md` 7.4: Emilies `[SPØR]` er erstattet med refleksjonen (ca. 255 ord). Commit `e8458af` på branchen `docs/personlig-refleksjon-emilie`, [PR #124](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/124).
- Første versjon ble erstattet med Emilies egen omskrevne tekst (ca. 258 ord) med de fire rettelsene, i en ny commit på samme branch.
- Carolines del av 7.4 (ca. 274 ord), som hun sendte til Emilie, er lagt inn ordrett i samme PR (`95c215a`). Eksempelet med «skadefri» er sjekket mot [kodegjennomgangen av Epic 4](../../.docs/implementation-artifacts/code-review-epic-4.md). PR-tittel og beskrivelse er oppdatert.
- Knuts del av 7.4 (ca. 229 ord) er lagt inn ordrett i samme PR (`b228dda`). Alle tre delene av 7.4 er dermed fylt ut, og kapittel 1–7 er på ca. 4570 ord (grense 5000).
- Språkrettelser i Knuts del etter Emilies godkjenning (`3ffd040`): «comite» → «committe», «kontekst vinduets» → «kontekstvinduets», «prd» → «PRD», «AI» → «KI».
- Skjermbilder: verken malen (vedlegg «valgfritt») eller sensorveiledningen krever skjermbilder i rapporten. Kriterium 6 sier «gjerne med skjermbilde» om README, og README har allerede to. Emilie valgte alternativ A: vedlegget lenker til `tests/manual-testing/` og testskjemaet (`1d3d7fc`). Coachen mangler bilder (M7–M9), så de skal legges i samme mappe.
- Statusboksen «førsteutkast» er fjernet (`81b9bc3`), og ordtallet er satt til «ca. 4560 (kapittel 1–7, uten vedlegg)». Malinstruksen «Forventet lengde» er fjernet (`7bbd69d`). Telling uten lenker og markdown-tegn: hele fila ca. 4660, kapittel 1–7 ca. 4560, 7.4 ca. 770.
- Punktet fra 2026-12-03 om [SPØR]-punktene er lukket i issues.md: ingen [SPØR] står igjen i rapporten.
- Notert: raden om README-skjermbilde i `sensorveiledning-sporbarhet.md` (linje 52) sier fortsatt at skjermbildet «kommer».

### Åpne punkter
- Legg skjermbilder fra M7–M9 (særlig coachen med et planforslag) i `tests/manual-testing/` og før dem inn i testskjemaet.
