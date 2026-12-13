# AI steering file link check

## 2026-12-13 kl. 18:32 — Knut Aardal

### Oppgave
Check that the links in Knut's AI steering file (`.docs/implementation-artifacts/ki-styring-knut.md`) work, and turn the plain-text PR references into links.

### Prompts
> kan du sjekke lenkenen i min KI-styringsfil?

> ja [to turning PR #19 and #90 into links]

### Plan
- Resolve every relative Markdown link in the file against the file system.
- Check that the referenced commit hashes exist and that the PR numbers match the content of each example (`gh pr view`).
- Turn the plain-text PR references into links.

### Resultat
- All 23 relative links resolve. Commits `6889ddd`, `07ffb1b` and `0da7047` exist. PRs #7, #9, #15, #16, #19 and #90 exist, are merged, and their titles match the examples.
- `ki-styring-knut.md`: "PR #19" (example 12) and "PR #90" (example 20) are now links to GitHub. Not committed; the working branch was `fix/gh-135-fanetekster`.

### Åpne punkter
Ingen.
