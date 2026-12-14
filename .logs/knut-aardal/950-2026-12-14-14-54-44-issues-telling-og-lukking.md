# Issues: count and close outdated items

## 2026-12-14 kl. 14:54 — Knut Aardal

### Oppgave
Count the open items in the group's `issues.md` files, then close the two items that had become outdated.

### Prompts
> hvor mange punkter står åpne i våre issues.md-filer nå?

> ja, lukk de to [on the suggestion to close the M9 item and the Caroline cleanup item]

### Plan
- Count `- [ ]` and `- [x]` in `.logs/*/issues.md`.
- Check whether the open items are still valid against the code, git history and the other files.
- Close the outdated items in `.logs/knut-aardal/issues.md`.

### Resultat
- Before this session, 6 items were open: Caroline 0, Emilie 1 and Knut 5.
- I suggested closing two of Knut's items as outdated, and the user agreed:
  - The M9 item (from the Epic 4 retro): M9 was rerun on 14.12 after #119, and commit 9a6cc6a recorded it with two screenshots. One deviation from the item: the result is in `tests/manual-testing/testskjema.md`, not in `manuell-testplan.md` as the item said. The test plan only holds the test steps.
  - Caroline's `issues.md` cleanup: her file has 0 open items.
- After this session, 4 items are open: Knut 3 (kriterium 3 row, refleksjonsrapport §6.1, Vercel duplicate) and Emilie 1 (M6).

### Åpne punkter
Ingen nye.
