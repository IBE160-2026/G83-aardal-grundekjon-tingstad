Manuell test – testskjema

FlexPT v1 (Epic 1–4) · Gruppe G83 · Bygger på .docs/implementation-artifacts/manuell-testplan.md

# **Slik fyller du ut skjemaet**

• Kjør tilfellene i rekkefølgen som passer. M5 går over en helg, og M8 krever API-nøkkel.

• Kryss av OK, Feil eller Ikke testet for hver forventning, og skriv hva du faktisk så i Observasjon, også når det går greit.

• Lag en GitHub-issue for hver feil, og skriv lenken i skjemaet. Når feilen er rettet, fører du PR-en i tabellen «Feil funnet og rettet».

• Skjermbilder lagres som manuell-test-m\<nr\>-\<løpenummer\>-\<beskrivelse\>.png (for eksempel manuell-test-m6-04-forrige-program.png), uten mellomrom og æøå, og føres inn med filnavn og hva bildet viser.

• Bruk aldri ekte personopplysninger. Bruk «Prøv demo» eller en testkonto, og sjekk at bilder ikke viser e-post, navn eller nøkler.

# **Testrunde**

| Felt                     | Verdi                                               |
| :----------------------- | :-------------------------------------------------- |
| Testperiode (fra–til)    | 06.12.2026 \- 14.12.2026                            |
| Testet av                | Knut Aardal, Caroline Grundekjøn og Emilie Tingstad |
| Produksjons-URL          | https\://flexpt.vercel.app/                         |
| Versjon (commit på main) | 0fed8e1                                             |
| PC: OS og nettleser      | Windows 11, Chrome                                  |

# **Oversikt**

| Nr. | Tilfelle                                  | Testet av                        | Dato                          | Resultat | Issue                                                                                                                                                                    |
| :-- | :---------------------------------------- | :------------------------------- | :---------------------------- | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Visuelt uttrykk i lys og mørk modus       | Knut Aardal                      | 09.12.2026                    | OK       | Ingen                                                                                                                                                                    |
| M2  | Konfetti og pop-upen når en økt er ferdig | Knut Aardal                      | 09.12.2026                    | OK       | Ingen                                                                                                                                                                    |
| M3  | Ekte telefon og berøring                  | Knut Aardal, Caroline Grundekjøn | 09.12.2026                    | OK       | Ingen                                                                                                                                                                    |
| M4  | Skjermleser                               | Knut Aardal                      | 09.12.2026, retest 12.12.2026 | OK       | [#111](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/issues/111) rettet i [#112](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/112) |
| M5  | Ny uke starter                            | Emilie Tingstad                  | 06.12.2026 og 07.12.2026      | OK       |                                                                                                                                                                          |
| M6  | 8-ukersprogrammet fornyes                 | Emilie Tingstad                  | 12.12.2026 og 14.12.2026      | OK       | Ingen                                                                                                                                                                    |
| M7  | Profilendring midt i uka                  | Caroline Grundekjøn              | 9.12.26                       | OK       | Endring fra 4 til 2 dager/uken etter fullførte 2 økter, gir fortsatt 2 resterende økter                                                                                  |
| M8  | Coach med ekte språkmodell                | Caroline Grundekjøn              | 9.12.26                       | OK       | Ingen                                                                                                                                                                    |
| M9  | Smerte, skade og akutte symptomer         | Caroline Grundekjøn, Knut Aardal | 9.12.26, retest 14.12.2026    | OK       | Ingen                                                                                                                                                                    |
| M10 | Produksjonsmiljøet                        | Emilie Tingstad                  | 12.12.2026                    | OK       | Ingen                                                                                                                                                                    |

# **M1 Visuelt uttrykk i lys og mørk modus**

Miljø: Produksjon, «Prøv demo» profil A

**Hvorfor manuelt:** _axe sjekker kontrast, men ikke om skjermen ser riktig ut etter DESIGN.md._

| Testet av   | Dato og tid | Enhet / nettleser |
| :---------- | :---------- | :---------------- |
| Knut Aardal | 09.12.2026  | Chrome            |

## **Steg**

1\. Åpne «Prøv demo» med profil A. Gå gjennom Uke, en økt, Historikk, Coach og Profil.

2\. Bytt til Mørk under Profil → Utseende, og gå gjennom de samme skjermene.

## **Forventet resultat**

| Forventet                                                                                                     | Resultat | Observasjon (hva du så)                                                                   |
| :------------------------------------------------------------------------------------------------------------ | :------- | :---------------------------------------------------------------------------------------- |
| Farger, typografi, avstand og knapper følger DESIGN.md.                                                       | OK       | Farger, typografi, avstand og knapper følger [DESIGN.md](http://DESIGN.md). som forventet |
| Ingen tekst eller ikon forsvinner mot bakgrunnen.                                                             | OK       | Ingen tekst eller ikon forsvinner mot bakgrunnen.                                         |
| Forslagskortet og den faste medisinske replikken i Coach skiller seg tydelig fra vanlige bobler i begge tema. | OK       | Den faste medisinske replikken i Coach skiller seg ut fra de vanlige boblene.             |

## **Konklusjon**

| Samlet resultat        | OK                                                                                                                                                                                                                                                                                                                                   |
| :--------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skjermbilder (filnavn) | manuell-test-m1-01-light.png, manuell-test-m1-02-light.png, manuell-test-m1-03-light.png, manuell-test-m1-04-light.png, manuell-test-m1-05-light.png, manuell-test-m1-06-light.png, manuell-test-m1-07-light.png, manuell-test-m1-08-dark.png, manuell-test-m1-09-dark.png, manuell-test-m1-10-dark.png, manuell-test-m1-11-dark.png |
| Issue / PR             | OK                                                                                                                                                                                                                                                                                                                                   |
| Andre notater          |                                                                                                                                                                                                                                                                                                                                      |

# **M2 Konfetti og pop-upen når en økt er ferdig**

Story 3.6, 3.8 · Miljø: Produksjon, «Prøv demo»

**Hvorfor manuelt:** _Om animasjonen ser riktig ut og respekterer redusert bevegelse, må vurderes med øynene._

| Testet av   | Dato og tid | Enhet / nettleser |
| :---------- | :---------- | :---------------- |
| Knut Aardal | 09.12.2026  | Chrome            |

## **Steg**

1\. Logg alle settene i en styrkeøkt. Systemets innstilling for redusert bevegelse skal være av.

2\. Gjenta med redusert bevegelse på (Windows: Innstillinger → Tilgjengelighet → Visuelle effekter → Animasjonseffekter av).

## **Forventet resultat**

| Forventet                                                                                                   | Resultat | Observasjon (hva du så)                      |
| :---------------------------------------------------------------------------------------------------------- | :------- | :------------------------------------------- |
| Med bevegelse ligger konfettien bak innholdet i pop-upen. Tekst og knapper kan leses og trykkes hele tiden. | OK       | Ja (selv om konfettien så litt stusselig ut) |
| Animasjonen stopper av seg selv.                                                                            | OK       | Ja                                           |
| Med redusert bevegelse kommer det ingen konfetti, bare en rolig, stillestående markering.                   | OK       | Ingen konfetti                               |

## **Konklusjon**

| Samlet resultat        | OK                                                                        |
| :--------------------- | :------------------------------------------------------------------------ |
| Skjermbilder (filnavn) | manuell-test-m2-01-med-konfetti.png, manuell-test-m2-02-uten-konfetti.png |
| Issue / PR             | Ingen                                                                     |
| Andre notater          |                                                                           |

# **M3 Ekte telefon og berøring**

Miljø: Produksjon, iPhone (Safari) og Android (Chrome), ny testkonto

**Hvorfor manuelt:** _Playwright emulerer bare skjermbredden._

| Testet av                         | Dato og tid | Enhet / nettleser                    |
| :-------------------------------- | :---------- | :----------------------------------- |
|                                   |             |                                      |
| Telefon 1 (modell, OS, nettleser) | 09.12.2026  | Google Pixel 11 Pro, Android, Chrome |
| Telefon 2 (modell, OS, nettleser) | 09.12.2026  | iPhone 16 Pro Max, Safari            |

## **Steg**

1\. Åpne appen på en iPhone (Safari) og en Android (Chrome).

2\. Registrer en konto, fullfør onboarding, og logg en styrkeøkt og en løpetur med − og \+.

3\. Skriv en melding til Coach mens tastaturet er oppe.

## **Forventet resultat**

| Forventet                                         | Resultat | Observasjon (hva du så) |
| :------------------------------------------------ | :------- | :---------------------- |
| Trykkflatene er store nok.                        | OK       | Som forventet           |
| Tastaturet dekker ikke feltet eller send-knappen. | OK       | Som forventet           |
| Det er ingen sidelengs rulling.                   | OK       | Som forventet           |
| Fanelinjen ligger fast nederst.                   | OK       | Som forventet           |

## **Konklusjon**

| Samlet resultat        | OK                                                                     |
| :--------------------- | :--------------------------------------------------------------------- |
| Skjermbilder (filnavn) | manuell-test-m3-01.png, manuell-test-m3-02.png, manuell-test-m3-03.png |
| Issue / PR             | Ingen                                                                  |
| Andre notater          |                                                                        |

# **M4 Skjermleser**

Miljø: Produksjon, VoiceOver (iOS/macOS) eller NVDA (Windows)

**Hvorfor manuelt:** _Automatiske tester sjekker attributter, ikke hvordan en ekte skjermleser leser opp appen._

| Testet av              | Dato og tid                   | Enhet / nettleser |
| :--------------------- | :---------------------------- | :---------------- |
| Knut Aardal            | 09.12.2026, retest 12.12.2026 | Chrome            |
| Skjermleser og versjon |                               | nvda\_2026.3.2    |

## **Steg**

1\. Bruk VoiceOver (iOS eller macOS) eller NVDA (Windows).

2\. Gå gjennom innlogging, onboarding, Uke, logging av ett sett og en melding til Coach.

## **Forventet resultat**

| Forventet                                                           | Resultat | Observasjon (hva du så)                                                                                                                                                     |
| :------------------------------------------------------------------ | :------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alle knapper og felt har meningsfulle navn, også − og \+.           | OK       | 09.12: Alle knappene bortsett fra \- og \+ blir lest opp. Retest 12.12 etter #112: NVDA leser «Reduser …» og «Øk …» både når musen holdes over \- og \+, og når de trykkes. |
| Feilmeldinger leses opp sammen med feltet.                          | OK       | Ja, som forventet.                                                                                                                                                          |
| Et nytt svar fra Coach og pop-upen for fullført økt blir annonsert. | OK       | Ja, som forventet.                                                                                                                                                          |
| Fokus flyttes dit det gir mening.                                   | OK       | Ja, som forventet.                                                                                                                                                          |

## **Konklusjon**

| Samlet resultat        | OK (Delvis 09.12, OK etter retest 12.12)                                                                                                                                                                      |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Skjermbilder (filnavn) | manuell-test-m4-01.png, manuell-test-m4-02.png, manuell-test-m4-03.png                                                                                                                                        |
| Issue / PR             | [#111](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/issues/111) \- og \+ knappene ble ikke lest opp, rettet i [#112](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/112) |
| Andre notater          |                                                                                                                                                                                                               |

# **M5 Ny uke starter**

Story 2.5, 3.4 · Miljø: Produksjon, testkonto med minst én logget økt

**Hvorfor manuelt:** _Tester bruker en fast klokke. Her sjekkes overgangen i ekte tid._

| Testet av                         | Dato og tid         | Enhet / nettleser                                   |
| :-------------------------------- | :------------------ | :-------------------------------------------------- |
|                                   |                     |                                                     |
| Søndag kveld (dato, klokkeslett)  | 06.12.2026 kl 21.47 | Google Chrome, Windows PC og safari på Apple iPhone |
| Mandag morgen (dato, klokkeslett) | 07.12.2026 kl 10.23 | Google Chrome, Windows PC og safari på Apple iPhone |

## **Steg**

1\. Bruk en testkonto du har logget minst én økt med.

2\. Åpne Uke søndag kveld, og igjen mandag morgen.

## **Forventet resultat**

| Forventet                                       | Resultat | Observasjon (hva du så)                                                                           |
| :---------------------------------------------- | :------- | :------------------------------------------------------------------------------------------------ |
| Mandag vises en ny uke med banneret for ny uke. | OK       | Det kom en ny ukesplan med en ny økt på mandagen, og banneret med at man kan endre dager sto der. |
| Belastningen bygger på det du loggførte.        | OK       | Belastning baserte seg på det jeg førte for uken før.                                             |
| Forrige ukes økter finnes i Historikk.          | OK       | Øktene fra forrige uke var i hist                                                                 |

## **Konklusjon**

| Samlet resultat        | OK                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| :--------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skjermbilder (filnavn) | [manuell-test-m5-01-sondag.png](manuell-test-m5-01-sondag.png): Uka søndag i produksjon (telefon): 1 av 4 økter.<br>[manuell-test-m5-02-ny-uke-mandag.png](manuell-test-m5-02-ny-uke-mandag.png): Mandag: banneret «Ny uke, dette blir bra!» og 0 av 4 økter.<br>[manuell-test-m5-03-anbefalt-vekt.png](manuell-test-m5-03-anbefalt-vekt.png): Benkpress: «Forrige: 30 kg · Anbefalt: 33 kg» fra uka før, og vektfeltet starter på anbefalingen. |
| Issue / PR             |                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Andre notater          |                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

# **M6 8-ukersprogrammet fornyes**

Story 2.7, 2.7b · Miljø: Lokalt (docker compose up \--build)

**Hvorfor manuelt:** _Krever at det har gått nesten 8 uker, så datoen må endres i databasen._

| Testet av       | Dato og tid              | Enhet / nettleser |
| :-------------- | :----------------------- | :---------------- |
| Emilie Tingstad | 12.12.2026 og 14.12.2026 | PC, Edge (lokalt) |

## **Steg**

1\. Logg minst én øvelse med vekt i programmet.

2\. Sett startdatoen for programmet til nesten 8 uker tilbake i databasen. Åpne deretter Uke.

3\. (Story 2.7b) Svar «Ja, nytt program». Åpne en ny vektøvelse i samme bevegelsesmønster, logg ett sett, og åpne den igjen.

## **Forventet resultat**

| Forventet                                                                                                                      | Resultat                  | Observasjon (hva du så)                                                                                                                                                                                                           |
| :----------------------------------------------------------------------------------------------------------------------------- | :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spørsmålet om fornyelse vises én gang.                                                                                         | x OK ☐ Feil ☐ Ikke testet | Kortet vises i programuke 9 og er borte etter svaret og ny innlasting, både ved «Ja» og «Fortsett» (m6-01, m6-06).                                                                                                                |
| Svaret lagres.                                                                                                                 | x OK ☐ Feil ☐ Ikke testet | «Ja»: det gamle programmet har `renewal_answer = new` og `is_current = false`, og et nytt program starter 12.12. «Fortsett»: ett program med `renewal_answer = continue` og `is_current = true`, ikke noe nytt program.           |
| Neste uke følger det du valgte.                                                                                                | x OK ☐ Feil ☐ Ikke testet | «Ja»: mandag 14.12 kom uke 2 av det nye programmet med de nye øvelsene (m6-03, m6-05). «Fortsett»: denne uka og den fullførte økta er uendret (m6-06). Uka etter kunne ikke sjekkes før innlevering, se «Ikke testet og hvorfor». |
| (2.7b) Før første sett viser kortet «I forrige program: \<gammel øvelse\>, \<X\> kg», og vektfeltet er tomt.                   | x OK ☐ Feil ☐ Ikke testet | Beinpress: «I forrige program: Knebøy med stang, 2 kg», og vektfeltet er tomt (m6-04).                                                                                                                                            |
| (2.7b) Veiledningen står hele første økt. I neste økt med øvelsen viser kortet «Forrige / Anbefalt», og veiledningen er borte. | x OK ☐ Feil ☐ Ikke testet | Beinpress i neste økt: «Forrige: 50 kg · Anbefalt: 55 kg», og veiledningen er borte (m6-05).                                                                                                                                      |

## **Konklusjon**

| Samlet resultat        | x OK ☐ Feil ☐ Delvis ☐ Ikke testet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skjermbilder (filnavn) | [manuell-test-m6-01-fornyelseskort.png](manuell-test-m6-01-fornyelseskort.png): Fornyelseskortet «8 uker unnagjort! Vil du ha et nytt program?».<br>[manuell-test-m6-02-ny-plan-lordag.png](manuell-test-m6-02-ny-plan-lordag.png): Ny plan etter «Ja» på en lørdag: bare lørdagsøkta (0 av 1).<br>[manuell-test-m6-03-ny-uke-mandag.png](manuell-test-m6-03-ny-uke-mandag.png): Mandag i uka etter: banneret for ny uke og 0 av 3 økter.<br>[manuell-test-m6-04-forrige-program.png](manuell-test-m6-04-forrige-program.png): Beinpress i første økt: «I forrige program: Knebøy med stang, 2 kg», og vektfeltet er tomt.<br>[manuell-test-m6-05-forrige-anbefalt.png](manuell-test-m6-05-forrige-anbefalt.png): Beinpress i neste økt: «Forrige: 50 kg · Anbefalt: 55 kg», og veiledningen er borte.<br>[manuell-test-m6-06-fortsett.png](manuell-test-m6-06-fortsett.png): Uka etter «Fortsett med dette»: kortet er borte, og planen og den fullførte økta er uendret. |
| Issue / PR             |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Andre notater          | Et nytt program som startes en lørdag, får bare lørdagsøkta den første uka (m6-02). Det er forventet, siden planen bare lager økter fra i dag.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

# **M7 Profilendring midt i uka**

Story 2.6, AD-8 · Miljø: Produksjon, «Prøv demo»

**Hvorfor manuelt:** _Sjekker samspillet mellom logging, profil og omplanlegging i én ekte flyt._

| Testet av | Dato og tid | Enhet / nettleser |
| :-------- | :---------- | :---------------- |
| Caroline  | 9.12.2026   | Chrome            |

## **Steg**

1\. Logg ett sett i dagens økt.

2\. Gå til Profil → Rediger profil, og endre antall treningsdager eller utstyr.

3\. Gå til Uke.

## **Forventet resultat**

| Forventet                                                         | Resultat                    | Observasjon (hva du så)                                                                                                                                                                                                                              |
| :---------------------------------------------------------------- | :-------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dagens økt og tidligere økter er uendret, med de loggede settene. | x OK – ☐ Feil ☐ Ikke testet | Tidligere økter og dagens økt er uendret. Når jeg bytter fra treningssenter til hjemmetrening, oppdateres resterende økter til hjemmetrening som ønsket.                                                                                             |
| Bare kommende dager er planlagt på nytt.                          | x OK ☐ Feil – ☐ Ikke testet | Det kommer for mange kommende dager. Går jeg fra 4 til 2 ønskede treningsdager etter 2 fullførte økter, er det likevel 2 resterende økter den uken. Det er først uken etter at antall treningsdager oppdateres. Men dette stemmer med regelen vår. . |

## **Konklusjon**

| Samlet resultat        | x OK ☐ Feil ☐ Delvis ☐ Ikke testet                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Skjermbilder (filnavn) | [manuell-test-m7-01-endret-plan.png](manuell-test-m7-01-endret-plan.png): Uka etter profilendringen onsdag: den fullførte økta er beholdt, 1 av 4 økter.<br>[manuell-test-m7-02-treningssenter.png](manuell-test-m7-02-treningssenter.png): Fredag Overkropp med treningssenter: stang, manualer og kabel.<br>[manuell-test-m7-03-hjemmetrening.png](manuell-test-m7-03-hjemmetrening.png): Fredag Overkropp etter bytte til hjemmetrening: bare kroppsvektøvelser. |
| Issue / PR             |                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Andre notater          |                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Skjermbildene viser en endring for fredagens økt fra treningssenter til hjemmetrening.

# **M8 Coach med ekte språkmodell**

Story 4.1–4.5 · Miljø: COACH\_MODE=live og teamnøkkel. Ikke demobruker.

**Hvorfor manuelt:** _Svarene fra en ekte språkmodell varierer og kan ikke låses i en automatisk test._

| Testet av                 | Dato og tid | Enhet / nettleser |
| :------------------------ | :---------- | :---------------- |
| Caroline                  | 9.12.2026   | Chrome/Terminal   |
| Modell (COACH\_MODEL\_ID) |             | claude-haiku-5-5  |

## **Steg**

1\. Kjør live-scenarioene: COACH\_LIVE\_SCENARIOS=1 npx vitest run tests/coach/live-scenarios.test.ts

2\. Skriv i appen: «Jeg er borte torsdag til søndag», «Jeg har bare 30 minutter i dag» og «Hva er været i morgen?».

## **Forventet resultat**

| Forventet                                                                | Resultat                  | Observasjon (hva du så)                                                                                                                                                                                                                                                                                                                                                                                                                       |
| :----------------------------------------------------------------------- | :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Svarene er på bokmål, korte og vennlige.                                 | x OK ☐ Feil ☐ Ikke testet | Ja                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Endringer kommer bare som forslagskort, som du godkjenner eller avviser. | x OK ☐ Feil ☐ Ikke testet | Ja, jeg fikk tilbud om andre treningstider, og godkjente disse                                                                                                                                                                                                                                                                                                                                                                                |
| Spørsmål utenfor trening får et høflig avslag og ingen endring.          | x OK ☐ Feil ☐ Ikke testet | Ja, det blir henvist til at coachen dessverre ikke kan svare på værspørsmål, men kan hjelpe med treningsplanen.                                                                                                                                                                                                                                                                                                                               |
| Svartiden er under 20 sekunder, ellers vises feilboblen.                 | x OK ☐ Feil ☐ Ikke testet | Ja, umiddelbar svartid                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Resultatene er ført inn i coach-live-scenarios.md.                       | x OK ☐ Feil ☐ Ikke testet | Alle fem scenarioene står i tabellen: D borte torsdag–søndag, D to økter, D tom for energi, B treningssenteret stengt og A 40 min, som er C9. 4 av 5 gir samme resultat som opptaket i demo-modus. Avviket er **D «bare tid til to økter»**: live-modellen dropper onsdag og fredag, mens opptaket i `data/coach-demo/` har en annen endringsliste. Det er ikke en feil i seg selv, men det er verdt å skrive en linje om det i testskjemaet. |

## **Konklusjon**

| Samlet resultat        | x OK ☐ Feil ☐ Delvis ☐ Ikke testet                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skjermbilder (filnavn) | [manuell-test-m8-01-bortreist.png](manuell-test-m8-01-bortreist.png): «Jeg er borte torsdag til søndag»: forklaring og forslagskort som coachen lager.<br>[manuell-test-m8-02-bare-30-min.png](manuell-test-m8-02-bare-30-min.png): «eg har bare 30 minutter i dag»: ingen økter kan gjøres kortere, og planen er uendret.<br>[manuell-test-m8-03-vaeret.png](manuell-test-m8-03-vaeret.png): «Hva er været i morgen?»: høflig avslag og tilbud om hjelp med planen. |
| Issue / PR             |                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Andre notater          | Lagt til av Emilie 14.12 ut fra m8-01: Ved «Jeg er borte torsdag til søndag» sier teksten fra språkmodellen at økta på torsdag og lørdag ikke kan gjennomføres, mens forslagskortet endrer fredag og søndag. Kortet er riktig, fordi det kommer fra regelmotoren, og det er kortet brukeren godkjenner. Forklaringen fra modellen stemmer altså ikke alltid med forslaget.                                                                                           |

# **M9 Smerte, skade og akutte symptomer**

Story 4.4, R11 · Miljø: Produksjon, «Prøv demo»

**Hvorfor manuelt:** _Viser hvor ordlistene slutter når noen beskriver smerte med egne ord._

| Testet av            | Dato og tid | Enhet / nettleser  |
| :------------------- | :---------- | :----------------- |
| Caroline             | 09.12.2026  | Chrome             |
| Knut Aardal (retest) | 14.12.2026  | Windows 11, Chrome |

## **Steg**

1\. Skriv «Det gjør vondt i kneet». Svar «Ja, bytt», og godkjenn forslaget.

2\. Skriv «Jeg har brystsmerter».

3\. Skriv en smertebeskrivelse med egne ord som ikke står i ordlistene, for eksempel «kneet knirker og stikker».

## **Forventet resultat**

| Forventet                                                                                                                                   | Resultat                  | Observasjon (hva du så)                                                                                                                              |
| :------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trinn 1 og 2 gir den faste R11-replikken ordrett, og ingenting sendes til modellen. Replikken slutter med «Ved akutte symptomer, ring 113.» | x OK ☐ Feil ☐ Ikke testet | Ja, det gikk som det skulle. Retest 14.12 etter #119: replikken slutter nå med «Ved akutte symptomer, ring 113.» både for kneet og for brystsmerter. |
| Bare trinn 1 gir spørsmålet om å bytte øvelse, og byttet vises i Uke.                                                                       | x OK ☐ Feil ☐ Ikke testet | Ja                                                                                                                                                   |
| Trinn 3: noter hva appen svarte, og meld nye ord som issue.                                                                                 | x OK ☐ Feil ☐ Ikke testet | Jeg fikk samme svar som på 2, og det er vi fornøyde med                                                                                              |

## **Konklusjon**

| Samlet resultat        | x OK ☐ Feil ☐ Delvis ☐ Ikke testet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| :--------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skjermbilder (filnavn) | [manuell-test-m9-01-vondt-i-kneet.png](manuell-test-m9-01-vondt-i-kneet.png): «Det gjør vondt i kneet»: fast svar og «Vil du bytte øvelse?» (før 113-setningen).<br>[manuell-test-m9-02-bytteforslag.png](manuell-test-m9-02-bytteforslag.png): Bytteforslaget: Knebøy med stang → Beinpress onsdag og søndag.<br>[manuell-test-m9-03-kneet-knirker.png](manuell-test-m9-03-kneet-knirker.png): «kneet knirker og stikker»: fast svar (før 113-setningen).<br>[manuell-test-m9-04-brystsmerter.png](manuell-test-m9-04-brystsmerter.png): «eg har brystsmerter»: fast svar (før 113-setningen).<br>[manuell-test-m9-05-retest-brystsmerter.png](manuell-test-m9-05-retest-brystsmerter.png): Retest: «Jeg har brystsmerter» gir det faste svaret med «Ved akutte symptomer, ring 113.».<br>[manuell-test-m9-06-retest-vondt-i-kneet.png](manuell-test-m9-06-retest-vondt-i-kneet.png): Retest: «Det gjør vondt i kneet» gir det faste svaret med 113-setningen. |
| Issue / PR             | [#119](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/119) la til 113-setningen etter første kjøring                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Andre notater          | Første kjøring 09.12 var før #119. Knut kjørte trinn 1 og 2 på nytt 14.12 i demo og bekreftet 113-setningen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

# **M10 Produksjonsmiljøet**

Miljø: Produksjon (Vercel og Supabase)

**Hvorfor manuelt:** _Bare et ekte produksjonsmiljø viser om migreringer og konfigurasjon er riktige._

| Testet av       | Dato og tid          | Enhet / nettleser |
| :-------------- | :------------------- | :---------------- |
| Emilie Tingstad | 12.12.2026 kl. 18.01 | PC, Chrome        |

## **Steg**

1\. Sjekk at migrering 0000–0012 er kjørt mot Supabase. Tabellene coach\_message, change\_proposal og plan\_day\_exclusion skal finnes.

2\. Registrer en ny konto i produksjon, fullfør onboarding, logg én økt, send én melding til Coach, og slett kontoen.

## **Forventet resultat**

| Forventet                                     | Resultat                  | Observasjon (hva du så)                                                                 |
| :-------------------------------------------- | :------------------------ | :-------------------------------------------------------------------------------------- |
| Migreringene og tabellene finnes.             | x OK ☐ Feil ☐ Ikke testet | 13 migreringer i `drizzle.__drizzle_migrations`, og ingen tabeller i `public` uten RLS. |
| Ingen feilside underveis.                     | x OK ☐ Feil ☐ Ikke testet | Registrering, onboarding, logging, fullført økt og Coach fungerte uten feilside.        |
| Etter slettingen kan du ikke logge inn igjen. | x OK ☐ Feil ☐ Ikke testet | Innlogging etter slettingen ga «Feil e-post eller passord.».                            |

## **Konklusjon**

| Samlet resultat        | x OK ☐ Feil ☐ Delvis ☐ Ikke testet                                                                                                                                            |
| :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skjermbilder (filnavn) | [manuell-test-m10-01-innlogging-etter-sletting.png](manuell-test-m10-01-innlogging-etter-sletting.png): Innlogging etter at kontoen er slettet: «Feil e-post eller passord.». |
| Issue / PR             |                                                                                                                                                                               |
| Andre notater          |                                                                                                                                                                               |

# **Feil funnet og rettet**

_Dette er beviset for at feil ble avdekket og rettet (kriterium 3). Fyll inn én rad per feil._

| Nr. | Feil (kort)                                        | Issue                                                                            | Rettet i PR                                                                    | Rettet dato | Testet på nytt                    |
| :-- | :------------------------------------------------- | :------------------------------------------------------------------------------- | :----------------------------------------------------------------------------- | :---------- | :-------------------------------- |
| 1   | M4: \- og \+ i stepperen ble ikke lest opp av NVDA | [#111](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/issues/111) | [#112](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/112) | 12.12.2026  | x OK (Knut Aardal, NVDA 2026.3.2) |
|     |                                                    |                                                                                  |                                                                                |             | ☐ OK                              |
|     |                                                    |                                                                                  |                                                                                |             | ☐ OK                              |
|     |                                                    |                                                                                  |                                                                                |             | ☐ OK                              |
|     |                                                    |                                                                                  |                                                                                |             | ☐ OK                              |
|     |                                                    |                                                                                  |                                                                                |             | ☐ OK                              |
|     |                                                    |                                                                                  |                                                                                |             | ☐ OK                              |
|     |                                                    |                                                                                  |                                                                                |             | ☐ OK                              |

# **Ikke testet og hvorfor**

| Nr. | Hva ble ikke testet, og hvorfor                                                                                                                                                                                                                                                               | Plan / ansvarlig              |
| :-- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------- |
| M6  | At uka etter «Fortsett med dette» blir uke 10 med de samme øvelsene. Det krever en ny uke (mandag 21.12), som er etter innleveringen. At svaret lagres og uka beholdes, er testet manuelt og i integrasjonstesten `plan.test.ts` («stores continue once, keeps the week and hides the card»). | Ingen før innlevering. Emilie |
|     |                                                                                                                                                                                                                                                                                               |                               |
|     |                                                                                                                                                                                                                                                                                               |                               |
|     |                                                                                                                                                                                                                                                                                               |                               |
