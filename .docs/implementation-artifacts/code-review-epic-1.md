# Kodegjennomgang: Epic 1 (Innlogging, demo og konto)

**Dato:** 2026-12-03 · **Utført av:** Knut Aardal med Claude Code (`bmad-code-review`) · **Modus:** full, mot `epic-1-context.md` og spec 1.1–1.6

## Hva ble gjennomgått

- **Diff:** `afc2a24..0ebe801` på `main` (PR #23 og #27–#38: story 2.1 og 1.1–1.6), bare `src/` og `tests/`.
- **Utelatt:** de genererte migreringssnapshotene i `src/shared/db/migrations/meta/`. Konfigurasjonsfiler (`package.json`, `docker-compose.yml`, README osv.) og `data/exercises/` fra story 2.1 er utenfor diffen.
- **Omfang:** 87 filer, om lag 4 030 linjer.
- **Sjekket mot dagens kode:** diffen viser koden slik den var da Epic 1 var ferdig. Hvert funn er etterprøvd i koden på `main` (`bf331a3`), så funn som senere er rettet, ikke kommer med.

## Hvordan

Fire uavhengige gjennomganger kjørte parallelt. Hver hadde sin egen kontekst og så ikke de andres funn.

| Lag | Oppgave |
| --- | --- |
| Blind Hunter | Leste bare diffen, uten spec eller prosjektkontekst, og lette etter feil og mangler |
| Edge Case Hunter | Grensetilfeller og feilstier, og om commit-meldingenes påstander stemmer |
| Verification Gap | Oppførsel som ingen test ville fange hvis den ble ødelagt |
| Acceptance Auditor | Diffen mot akseptkriteriene og «Always»-reglene i spec 1.1–1.6 |

Hvert funn ble etterprøvd i koden før det fikk en dom: `high`, `medium`, `low` eller `false`. Funn med dommen `false` er avvist med begrunnelse. Det samme gjelder `low`-funn som brukere sjelden vil møte, og som det ville kostet mer kompleksitet å rette. Funn som allerede ble vurdert og avgjort i spec-enes egne gjennomganger (for eksempel i spec 1.4), er avvist med henvisning dit.

**Resultat:** 42 funn. 0 til beslutning, 5 å rette, 1 allerede utsatt, 34 avvist. Alle 5 er rettet på branchen `chore/code-review-epic-1` (se «Rettet» nederst). Acceptance Auditor fant ingen brudd på «Never»-reglene, og hver rad i I/O-matrisene som ble sjekket, har kode og test.

## Funn

### Å rette

- [x] [Review][Patch] **medium: Opprydningen når `isDemo` ikke kan settes, er ikke testet.** [`src/features/account/demo.ts:43-50`]
  - `signUpDemoUser` sletter den nye brukeren igjen hvis oppdateringen av `isDemo` feiler. Ingen test når denne grenen.
  - Fjernes slettingen, vil ingen test feile. Da kan en mislykket demostart etterlate en vanlig innlogget bruker med ukjent passord, som opprydningen aldri fjerner (den sletter bare `isDemo = true`).
  - Rettelse: test i `tests/integration/demo.test.ts` som får `update` til å feile én gang og sjekker at ingen ny bruker finnes og at økta er borte.
- [x] [Review][Patch] **medium: Valget av `prepare: false` for Supabase-pooleren er ikke testet.** [`src/shared/db/client.ts:31-32`]
  - Produksjon bruker pooleren på port 6543 (spec 1.6). CI bruker bare port 5432.
  - Snus `!pooled`, eller endres porten, vil produksjon feile med feil om prepared statements mens CI er grønn.
  - Rettelse: flytt valget til en liten ren funksjon og test 6543, 5432 og en ugyldig URL.
- [x] [Review][Patch] **low: Uventede feil ved innlogging og registrering er ikke testet.** [`src/features/account/actions.ts:65-67, 85-87`]
  - Ingen test når `unexpected`-svaret i `loginAction` eller `registerAction`.
  - Fjernes `< 500`-sjekken, vil en serverfeil vise «Feil e-post eller passord.», og ingen test fanger det.
  - Rettelse: test i `tests/integration/auth.test.ts` som får `signInEmail` og `signUpEmail` til å kaste en 500-feil og en vanlig `Error`.
- [x] [Review][Patch] **low: Feilmeldingen i slettedialogen blir kanskje ikke lest opp.** [`src/features/account/components/delete-account-button.tsx:34-38`]
  - `role="alert"` settes inn samtidig med teksten. Skjermlesere leser endringer i et varsel som allerede finnes, mer pålitelig enn et nytt varsel.
  - `FormAlert` og `DemoPicker` holder varselet på siden og bytter bare innholdet. Dialogen gjør det ikke.
  - Rettelse: alltid vis beholderen med `role="alert"`, og bytt bare teksten, som i `DemoPicker`.
- [x] [Review][Patch] **low: Overflødige `.gitkeep`-filer.** [`src/seed/.gitkeep`, `tests/integration/.gitkeep`]
  - Spec 1.1: «`.gitkeep` bare der en mappe ellers ville vært tom». Begge mappene har ekte filer.

### Utsatt

- [x] [Review][Defer] **Ingen grense for innloggingsforsøk eller nye demobrukere.** [`src/features/account/actions.ts`, `src/seed/actions.ts`] — utsatt allerede: står i [deferred-work.md](deferred-work.md) fra story 1.2 og 1.4, og er beskrevet som kjent begrensning i README.

### Avvist

**Blind Hunter**

- `low` Gamle demobrukere slettes bare når noen starter en ny demo: allerede vurdert i spec 1.4 (EC7). Teksten ble rettet til «Demobrukere eldre enn et døgn slettes», og AD-16 sier at de slettes ved neste demostart.
- `low` Ingen indeks for opprydningen: allerede avvist i spec 1.4 (BH8). Tabellen har bare demobrukere fra det siste døgnet.
- `low` `profile` håndhever lite i databasen: all skriving går gjennom `saveProfile` med Zod. Bare rå SQL kan lagre en ugyldig rad, og en CHECK per kolonne krever ny migrering.
- `false` 429 blir til «feil passord»: ingen rate limiter er aktiv for kallene fra Server Actions, så 429 oppstår ikke (se det utsatte funnet over).
- `low` Sperrelisten for demobrukere er håndholdt: de tre stiene dekker endepunktene som er slått på. Glemt passord er utsatt til versjon 2.
- `low` Temavelgeren kan sette tilbake feil tema etter raske klikk: krever at et tidligere valg feiler etter at et senere lyktes. Rettelsen legger til sporing med ref.
- `low` Ventetilstand vises bare med farge: `aria-disabled` leses opp som utilgjengelig, og knappen endrer både kant og tekst. En lastetekst i alle knapper er en designendring utover Epic 1.
- `low` Fokus flyttes ikke til feilen i slettedialogen: feilen krever databasebrudd. Opplesingen rettes i funnet over.
- `low` Rutestier er hardkodet flere steder: ingen rute mangler i dag. Felles konstanter er en refaktorering uten konkret feil.
- `low` Ingen safe-area for fanelinjen: appen har ikke manifest og kjører ikke i fullskjerm, så hjemindikatoren overlapper ikke i Safari.
- `low` Opprydningen kan skjule den opprinnelige feilen hvis slettingen også feiler: krever to databasefeil på rad.
- `low` `startDemoAction` sjekker ikke eksisterende økt: allerede avvist i spec 1.4 (EC3). Krever en gammel fane, og skader bare egen økt.
- `low` Linjeskift og hardkodet melding i seed-handlingene: kosmetisk.

**Edge Case Hunter**

- `false` 429 blir til «feil passord»: som over.
- `low` Registrering kan svare «e-posten er i bruk» for kontoen som nettopp ble laget: krever at Better Auth feiler etter at brukeren er lagret. Innlogging virker etterpå.
- `low` Utlogging lykkes stille ved 5xx fra `signOut`: uklart om Better Auth gir `APIError` eller vanlig feil ved databasebrudd. Krever databasebrudd.
- `low` Utlogging uten fanget feil ved databasebrudd: feilsiden vises. Krever databasebrudd.
- `low` Sletting krasjer til feilsiden hvis `getUserId` feiler: krever databasebrudd. Ingenting slettes.
- `low` Gammel feilmelding vises når dialogen åpnes igjen: bare etter en feilet sletting.
- `low` Dobbel innsending før `pending` er satt (innlogging): React setter `pending` før neste klikk i praksis. En ekstra ref gir mer kompleksitet.
- `low` Dobbelklikk på demoprofil før `pending` er satt: som over.
- `low` Temavelgeren setter tilbake feil tema: som over.
- `low` Opprydningen skjuler den opprinnelige feilen: som over.
- `low` En feilet opprydning stopper «Prøv demo»: samme databasebrudd ville stoppet registreringen uansett.
- `low` `saveProfile` og slettingen feiler begge: krever to databasefeil på rad.
- `false` Preview på Vercel feiler opprinnelsessjekken: preview-utrullinger har ikke `DATABASE_URL` (spec 1.6), så innlogging er ikke i bruk der.
- `low` `toProfile` kaster ved ugyldig rad: som funnet om CHECK over.
- `low` `Date.UTC` tolker år 0–99 som 19xx: appen bruker bare datoer fra i dag og fremover.
- `low` Påstanden «slettes etter et døgn»: som over (spec 1.4, EC7).
- `low` Påstanden «dobbelklikk gir én demobruker»: som over.

**Verification Gap**

- `low` `/set-password` er ikke testet for demobrukere: demobrukere har allerede passord, så endepunktet gjør ingenting for dem.

**Acceptance Auditor**

- `false` Story 2.1 er ikke i diffen: øvelsesbiblioteket ligger i `data/exercises/` og `scripts/`, som er utenfor `src/` og `tests/`. Det gjennomgås med Epic 2.
- `false` Konfigurasjonsfilene mangler i diffen: valgt avgrensning. README, `docker-compose.yml` og `.env.example` er sjekket i [repo-hygiene-2026-11-29.md](repo-hygiene-2026-11-29.md).
- `low` `app → shared` er ikke bevist med en lint-test: regelen i `eslint.config.mjs` tillater det. Hvis regelen sluttet å tillate det, ville `npm run lint` feile på nesten alle ruter, så feilen kan ikke gå ubemerket.
- `low` Hardkodede størrelser (`h-[3px]`, `basis-[8rem]`): ingen farger er hardkodet, og verdiene følger DESIGN.md. Nye tokens for engangsverdier gir lite.
- `false` Manuell oppgave i spec 1.6 er ikke krysset av: rettelsen er å endre spec-en. Produksjonssjekken står i [manuell-testplan.md](manuell-testplan.md).

## Rettet

Alle fem funn er rettet på `chore/code-review-epic-1`:

| Funn | Rettelse |
| --- | --- |
| Opprydning når `isDemo` feiler | Ny test i `tests/integration/demo.test.ts`: `update` feiler én gang, og testen sjekker at ingen bruker med demoadresse er igjen (demo eller ikke) og at økta er borte |
| `prepare: false` for pooleren | Valget er flyttet til `connectionOptions(url)` i `src/shared/db/client.ts`, testet i `tests/integration/db-client.test.ts` (6543, 5432, uten port, ugyldig URL) |
| Uventede feil ved innlogging og registrering | Fire nye tester i `tests/integration/auth.test.ts`: `signInEmail` og `signUpEmail` kaster en 500-feil fra Better Auth og en vanlig `Error`, og svaret er `unexpected`, ikke «feil passord» |
| Feilmelding i slettedialogen | `role="alert"` står nå alltid på siden og skjules når den er tom (`empty:hidden`), som i temavelgeren |
| Overflødige `.gitkeep` | `src/seed/.gitkeep` og `tests/integration/.gitkeep` er slettet |

**Kontroll:**

- Vitest: 536 bestått, 1 hoppet over (som før), mot Postgres fra `docker compose`.
- Playwright `account-deletion.spec.ts`: 5 bestått, også axe med dialogen åpen.
- `npm run lint`, `npm run format:check` og `tsc --noEmit` er grønne.
- De nye testene er prøvd mot ødelagt kode: uten slettingen i `signUpDemoUser`, med `if (isAPIError(error)) return wrongLogin;` og med `prepare: true` feiler de, slik de skal.
