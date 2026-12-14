# Manuell test: M9-retest og manglende felt i testskjemaet

## 2026-12-14 kl. 14:50 — Knut Aardal

### Oppgave
Finne ut hva som gjenstår av de manuelle testene (M1–M10). Deretter fylle inn felt som ikke krever nye tester, og føre inn Knuts retest av M9 etter at 113-setningen kom inn.

### Prompts
> hva gjenstår å gjøre av de manuelle testene?

> ja, bruk siste commit på main. PC OS og nettleser er Windows 11 og Chrome. Jeg har testet M9 på nytt og kan bekrefte at R11-replikken nå inneholder 113-setningen. To nye skjermbilder som dokumenterer dette er lastet opp i manual-testing mappen

### Plan
- Sammenligne `tests/manual-testing/testskjema.md` med Emilies logg [978 manuell-test-m6](../emilie-tingstad/978-2026-12-12-17-15-41-manuell-test-m6.md), `issues.md` og sporbarhetsfila.
- Fylle inn feltene på en egen branch, `docs/manuell-test-m9-retest-og-felt`, og oppdatere raden for kriterium 3.

### Resultat
- Status: M1–M5 og M7–M10 er OK. Bare M6 mangler i testskjemaet. Emilie fullfører den 14.12.
- `testskjema.md` (commit `9a6cc6a`):
  - Testrunde: commit `0fed8e1` (siste på main), Windows 11 og Chrome.
  - M8: modellen er `claude-haiku-5-5`, og «ført inn i coach-live-scenarios.md» er krysset av. Fila er utfylt (kjørt 2026-12-09).
  - M9: Knuts retest 14.12 etter #119 er ført inn. Forventningen nevner nå 113-setningen, og de to nye skjermbildene (`M9-2 brystsmerter.png`, `M9-2 vondt i kneet.png`) er lagt til. De er sjekket, og de viser demo-modus uten personopplysninger.
  - M6: forventningen for 2.7b følger nå den rettede testplanen. Veiledningen står hele første økt og er borte i neste økt med øvelsen.
  - Fila ble formatert med Prettier. Den var heller ikke Prettier-formatert før.
- `.docs/sensorveiledning-sporbarhet.md` (commit `87a8872`): raden for kriterium 3 er oppdatert. Nå mangler bare M6, så raden står fortsatt på 🟨.
- Lukket i `issues.md`: skjermbilder, commit og PC (linje 81), og avklaringen om M8 (linje 91).
- Pushet og PR [#141](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/141) opprettet mot main etter «ja, push og lag PR».

### Åpne punkter
- Sett raden «Manuelle testplaner» (kriterium 3) til ✅ når M6 er ført inn i testskjemaet. Dette finnes allerede som punkt i issues.md og er oppdatert der.
