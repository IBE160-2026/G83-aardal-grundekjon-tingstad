# AI steering file link check

## 2026-12-13 kl. 18:32 — Knut Aardal

### Oppgave
Check that the links in Knut's AI steering file (`.docs/implementation-artifacts/ki-styring-knut.md`) work, and turn the plain-text PR references into links.

### Prompts
> kan du sjekke lenkenen i min KI-styringsfil?

> ja [to turning PR #19 and #90 into links]

> ja [to committing the edit on its own branch from main and opening a PR]

> push

> Kan jeg sjekke lenkene i alle sine KI-styringsfiler?

> merge PR #137

### Plan
- Resolve every relative Markdown link in the file against the file system.
- Check that the referenced commit hashes exist and that the PR numbers match the content of each example (`gh pr view`).
- Turn the plain-text PR references into links.

### Resultat
- All 23 relative links resolve. Commits `6889ddd`, `07ffb1b` and `0da7047` exist. PRs #7, #9, #15, #16, #19 and #90 exist, are merged, and their titles match the examples.
- `ki-styring-knut.md`: "PR #19" (example 12) and "PR #90" (example 20) are now links to GitHub.
- The edit is unrelated to GH-135, so it was committed on its own branch `docs/ki-styring-knut-lenker` from `origin/main` (commit `ce36d29`) and opened as PR [#137](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/137). A temporary worktree was used because the prompt hook had changed `promptlogg.md`, which blocked switching branches; the file was then restored on `fix/gh-135-fanetekster`.
- The session log commits on `fix/gh-135-fanetekster` were pushed.
- Checked `ki-styring-caroline.md` and `ki-styring-emilie.md` the same way: all relative links resolve, all commit hashes exist, and every linked PR is merged and matches its example. The few plain-text PR numbers are linked elsewhere in the same example or sit inside a quote, so nothing was changed.
- At Knut's request, PR #137 was merged into `main` with a merge commit (`69efd44`) after all CI checks passed.

### Åpne punkter
Ingen.
