# Repo-hygiene: hemmeligheter og rotmappe

**Dato:** 2026-11-29 · **Utført av:** Caroline Grundekjøn med Claude Code · **Gjelder:** sensorveiledningen, kriterium 7

Gjenta sjekken før innlevering og etter større merger. Kommandoene under kan kjøres slik de står, i Git Bash fra prosjektroten.

## 1. Hemmeligheter i repo og historikk

Søket går gjennom diffen til alle commits på alle brancher. Ved kjøringen var det 464 commits.

```sh
git log --all -p --no-color | grep -nE 'sk-ant-[A-Za-z0-9_-]{20,}|postgres(ql)?://[^:@/ ]+:[^@ ]{6,}@|BETTER_AUTH_SECRET=[^ "<]{12,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY'
git log --all -p --no-color | grep -nE '(SECRET|API_KEY|TOKEN|PASSWORD)[A-Z_]*\s*[:=]\s*["'\'']?[A-Za-z0-9+/_-]{16,}'
git log --all --name-only --format= | grep -iE '(^|/)\.env' | sort -u
```

**Resultat:** ingen ekte hemmeligheter.

| Treff | Hvorfor det er greit |
| --- | --- |
| `postgres://flexpt:flexpt@localhost:5432/flexpt` (og `@db:5432` i `docker-compose.yml`) | Den lokale utviklings- og CI-databasen i Docker. Den er ikke tilgjengelig utenfra. |
| `BETTER_AUTH_SECRET: e2e-only-not-a-secret` / `local-dev-only-not-a-secret` | Faste testverdier for CI og lokal Docker. Navnet sier at de ikke er hemmelige. |
| `.env.example` | Den eneste env-fila som noen gang er committet. Den har bare plassholdere. |

Ingen Anthropic-nøkkel (`sk-ant-…`), Supabase-passord, GitHub-token eller privat nøkkel finnes i historikken. Treffene på `supabase.co` er lenker til dokumentasjon. Produksjonsverdiene ligger bare i Vercel og i GitHub Secrets.

## 2. Rotmappen

| Fil eller mappe | Vurdering |
| --- | --- |
| `README.md`, `PRODUCT.md`, `CLAUDE.md` | Prosjektdokumentasjon og agentinstruksjoner. Committet. |
| `package.json`, `package-lock.json`, `tsconfig.json`, `*.config.*`, `.prettierrc.json`, `eslint.config.mjs` | Verktøyoppsett som må ligge i roten. Committet. |
| `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example` | Kjøring med Docker, og miljøvariabler uten verdier. Committet. |
| `.next/`, `node_modules/`, `tsconfig.tsbuildinfo`, `next-env.d.ts` | Byggeartefakter. Ignorert i `.gitignore`. |
| `_bmad/`, `.claude/` | Lokal BMAD- og Claude-installasjon. Var allerede ignorert. |
| `.agents/`, `AGENTS.md`, `_bmad-output/` | BMAD-installasjonens kopier for andre agenter. `AGENTS.md` er en nøyaktig kopi av `CLAUDE.md`. **Lagt til i `.gitignore` nå**, siden de lå som løse, usporede filer. |

Ingen løse eller midlertidige filer er committet i roten.
