# Story 3.5 – forrige og anbefalt vekt, og pace

## 2026-11-28 kl. 23:23 — Caroline Grundekjøn

### Oppgave
Svare på hvor mange stories som gjenstår, avklare demo-seeden i party mode, få stabelen inn i `main` og lage del 1 av story 3.5.

### Plan
- Party mode med Mary, John, Sally, Winston og Amelia. Anbefalingen ble å merge stabelen først, og så levere 3.5 som to PR-er fra `main`: visning, deretter demo-seed som «Story 3.5 (del 2)». Brukeren godtok.
- Spec: [spec-3-5-see-previous-and-recommended-load-and-pace.md](../../.docs/implementation-artifacts/spec-3-5-see-previous-and-recommended-load-and-pace.md).

### Resultat
- Gjenstående stories: 3.5–3.8 og 4.1–4.5, altså ni (3.8 er should-have).
- Stabelen: PR #46–#50 ble merget inn i hverandres grener og ikke i `main`. Basegrenene ble ikke slettet, så GitHub flyttet dem aldri. KI opprettet samle-PR #51 fra 3.4-grenen til `main` (sjekket først at alle commitene var med), og brukeren merget den. CI på `main` er grønn. De sju gamle story-grenene er slettet på GitHub og lokalt.
- En lokal, upushet loggseksjon (PR #43) ble slettet ved en feil sammen med en gammel gren, og hentet tilbake fra reflog (`b118b0b`).
- 3.5 del 1: `formatPace` i motoren. Forrige vekt eller reps per øvelse, og anbefalt vekt fra planen. «Forrige / Anbefalt» på øvelseskortet, med vektfeltet utfylt. Pace-linje på Uke og utfordring for rask kort tur. Integrasjonstester og E2E-sjekker. Lint, typesjekk, format, `next build` og 252 tester er grønne lokalt.
- Commits `8622e20`, `72876ae`, `00f7233`, `488a27b`. Pushet. PR #52 er opprettet mot `main`: https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/52

**KI-forslag som ble rettet eller presisert (kriterium 1):**
- KI sin plan om at GitHub ville flytte de stablede PR-ene til `main` holdt ikke, fordi basegrenene ikke ble slettet. Det ble ryddet opp med samle-PR #51. Lærdom: unngå lange stabler, og slett basegrenen etter hver merge.
- KI slettet en lokal gren med en upushet commit. Den ble gjenopprettet. Lærdom: sjekk upushede commits før `git branch -D`.

### Åpne punkter
- «Story 3.5 (del 2): demo seed» gjenstår (egen spec og PR), og må merges før 3.6.
- Migrering 0004–0007 må kjøres mot Supabase nå som de er i `main`.
- En Vercel-preview (prosjektet aardal-grundekjon-tingstad) feiler på PR-ene, mens g83-prosjektet er grønt. Det må sjekkes om det gamle Vercel-prosjektet kan fjernes.
- Database- og E2E-testene for PR #52 må gå grønt i CI.
