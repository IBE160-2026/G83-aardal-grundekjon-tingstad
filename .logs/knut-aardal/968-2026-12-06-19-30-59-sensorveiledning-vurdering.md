# Sensorveiledning-vurdering

## 2026-12-06 kl. 19:30 — Knut Aardal

### Oppgave
Knut asked for an assessment of how well the project meets the criteria in the grading guide (`.docs/sensorveiledning-del1.md`), and then for the traceability file to be brought up to date.

### Prompts
> Hvordan vurderer du måloppnåelse av kriteriene i sensorveiledningen basert på det vi har laget så langt?

> ja [på spørsmålet om å oppdatere sporbarhetsfila: tomme statusceller og utdaterte «gjenstår Emilie»-punkter]

> push og lag pr

### Plan
- Read the grading guide and `.docs/sensorveiledning-sporbarhet.md`.
- Gather evidence: commits per author and week, large commits, tracked junk, test folders, README sections, PR reviews and comments, manual test plan results, open points in `issues.md`.
- Estimate a grade per criterion and the weighted score; list the most valuable remaining actions.
- Update the criterion 1 rows in the traceability file on a new branch from `main`.

### Resultat
Assessment (given in chat, the app and tests were not run): criterion 1 B (A possible), 2 A–B, 3 A, 4 A–B, 5 A–B, 6 B, 7 A; weighted score about 4.4 (high B), about 4.8 (A) in the optimistic case. Main risk: 78 % of the commits (493 of 633) are from weeks 48–49, and much of the process documentation was written or recovered 3–6 December. Other gaps: the manual test plan result table is empty, README has no screenshot, no clean-machine run from README yet, PR feedback is comments only (95 of 99 PRs), no formal GitHub reviews.

Traceability file updated on branch `docs/sporbarhet-status-update` (commit 2d4be79):
- «BMAD-dokumenter … oppdateres»: PRD at v1.7 changed on eight dates, epics.md on four, links to the four retrospectives.
- «Jevn commit-historikk»: was empty; now states the numbers and explains why the history is dense at the end.
- «Samarbeid over tid»: was empty; commits and merged PRs per member.
- «Lagrede prompts» and «KI-forslag … avvist eller rettet»: Emilie's prompt log and `ki-styring-emilie.md` (15 examples) are in place, so «Gjenstår/Remaining: Emilie» is replaced.

Pushed and opened [PR #100](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/100).

Closed in issues.md: the 2026-10-31 point about agreeing on a git workflow (branch + PR per story is followed in Epics 2–4).

### Åpne punkter
- Run the whole manual test plan (M1–M10) and fill in the result table in `manuell-testplan.md` (criteria 2 and 3).
- Install and run the app from a clean clone following only README, before submission (criterion 6).
- Tidy the three `issues.md` files (about 96 open points in total) so resolved items are closed before submission.
- Optional: a few formal GitHub reviews by another group member as extra evidence of collaboration.
