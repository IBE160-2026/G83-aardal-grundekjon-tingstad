# Rydd issues og logger

## 2026-12-13 kl. 21:36 — Caroline Grundekjøn

### Oppgave
Caroline ville rydde i loggmappa `.logs/caroline-grundekjon/`: få orden på `issues.md` og avklare eller lukke alle åpne punkter.

### Prompts
> hvordan fikser jeg issues-filen

> ja, og oppklar eller fjern det som står åpent. poenget er å rydde i mappen

> jeg har slettet vercel-prosjektet

### Plan
- Diagnose: to issues-filer (`caroline-grundekj-n/` og `caroline-grundekjon/`) og en feilplassert `.logs/caroline-grundekjon/.logs/` laget av den lokale prompt-hooken, som brukte `data.cwd` som rot.
- **KI-forslaget ble rettet underveis:** Første forslag var å slå sammen mappene og rette `log-prompt.cjs`. Det viste seg at main allerede hadde gjort begge deler (sammenslåing 05.12., ny hook `scripts/append-prompt.mjs` som bruker `CLAUDE_PROJECT_DIR`). Den lokale branchen `chore/prompt-hook` lå 337 commits bak. Arbeidet ble derfor gjort på en ny branch fra main.
- Gikk gjennom hvert åpent punkt mot repoet og møtereferatet [mote-2026-12-12.md](../../.docs/mote-2026-12-12.md).

### Resultat
Branch `chore/rydd-caroline-logger` fra `origin/main`:
- `62b0c03`: tre øktlogger fra 06.12. (prompt-hook, manuell-testskjema, treg-demostart) tatt med uendret fra `chore/prompt-hook`.
- `e2e41ef`: 68 prompter fra den gamle `prompt.md` og den feilplasserte `.logs/`-mappa lagt inn i `promptlogg.md` i formatet til `append-prompt.mjs`. `prompt.md` og den ekstra mappa er fjernet.
- `5c6ab9e`: resultatet av live-scenarioene fra 09.12. i `coach-live-scenarios.md` (lå ukommittert).
- `70e6645`: `issues.md` slått sammen med punktene fra `chore/prompt-hook`. Alle åpne punkter er lukket med henvisning (møtet 12.12., `testskjema.md`, kodegjennomgangsfilene, PR #82/#102/#103, GH-128, `deferred-work.md`), bortsett fra slettingen av Vercel-duplikatet.
- `.claude/settings.local.json` (ikke i git) slår på `scripts/append-prompt.mjs`, slik `.logs/README.md` beskriver.

### Åpne punkter
- Vercel-duplikatet er slettet av Caroline (bekreftet i økten), og punktet er lukket.
- `.docs/implementation-artifacts/manuell-testskjema.docx` og `.codex/` ligger utracket. Testskjemaet finnes allerede som `tests/manual-testing/testskjema.md`, så Word-fila kan trolig slettes.
