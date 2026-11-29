# Coach-scenarier mot live-modellen (Story 4.5)

**Ikke kjørt ennå.** Kjøringen krever en API-nøkkel fra teamet og koster litt penger, så den gjøres av et teammedlem med egen nøkkel, ikke i CI.

Slik kjører du den (PowerShell):

```powershell
$env:COACH_LIVE_SCENARIOS = "1"; $env:ANTHROPIC_API_KEY = "<din nøkkel>"; npx vitest run tests/coach/live-scenarios.test.ts
```

Testen sender de fem scenarioene (D borte torsdag–søndag, D to økter, D tom for energi, B treningssenteret stengt og C9) til live-modellen med samme forespørsel som appen bruker, kjører svaret gjennom planmotoren og skriver resultatet hit: dato, modell-id, endringene modellen foreslo, resultatet i motoren og om det er det samme som opptaket i `data/coach-demo/`. Commit fila etterpå.
