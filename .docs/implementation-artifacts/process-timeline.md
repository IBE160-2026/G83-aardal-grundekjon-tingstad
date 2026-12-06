# Process timeline

How the work on Flex PT moved from plan to code, week by week, with the PRs that carry each step. It explains why most commits are from the last two weeks: the group followed the BMAD order (brief → PRD → UX → architecture → epics → sprint planning) and did not start the code until the plan was ready. The numbers are from `git log` on `main` and the GitHub PR list, read on 2026-12-06.

## Phases

| Weeks | Dates | Phase | What was made | PRs |
|---|---|---|---|---|
| 37–38 | 2026-09-07 – 09-17 | Brief | Repo created; BMAD installed; product brief | – |
| 41 | 2026-10-06 – 10-11 | Feedback and first PRD | Teacher feedback on the brief, brief updated; PRD v0.1 | [#1](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/1)–[#3](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/3) |
| 44 | 2026-10-31 | Group workday: PRD | Research on the training rules; PRD v0.2–v0.5; grading guide and traceability matrix | [#4](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/4)–[#7](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/7) |
| 45–46 | 2026-11-08 – 11-11 | PRD and UX | PRD v0.6–v1.0; UX: DESIGN.md, EXPERIENCE.md, wireframes and mockups | [#8](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/8)–[#11](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/11) |
| 47 | 2026-11-16 – 11-23 | Architecture, epics, readiness | PRD v1.1 via `bmad-correct-course` after UX; architecture (AD-1–AD-18); epics and stories; PRD v1.2–v1.6; sprint planning; exercise library data (Story 2.1) | [#12](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/12)–[#25](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/25) |
| 48 | 2026-11-25 – 11-29 | Implementation | All 26 v1 stories, one branch and PR each, with CI; Epic 4 code review; manual test plan; secret scan of the history | [#27](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/27)–[#69](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/69) |
| 49 | 2026-11-30 – 12-06 | Review and documentation | Code reviews of Epics 1–3 with fixes; Story 2.7b (from the Epic 3 review); prompt logs and AI-steering examples; retrospectives; first draft of the reflection report | [#70](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/70)–[#100](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/100) |

## Commits per week

All commits on `main`, merges included.

| Week | 37 | 38 | 41 | 44 | 45 | 46 | 47 | 48 | 49 |
|---|---|---|---|---|---|---|---|---|---|
| Commits | 1 | 3 | 8 | 35 | 3 | 24 | 66 | 301 | 192 |

Weeks 48 and 49 hold 493 of the 633 commits (78 %). What they contain:

| Week | Story commits | Session logs (`Logg:`) | Merge commits | Other (reviews, docs, fixes) |
|---|---|---|---|---|
| 48 | 171 | 66 | 48 | 16 |
| 49 | 3 | 64 | 35 | 90 |

- **Week 48 is the implementation.** The story commits are small and each starts with the story ID (`Story 3.1: …`). The 26 stories landed through about 40 PRs in five days. This was possible because each story had a spec with acceptance criteria before it was built (see `spec-*.md` in this folder), but it also means the code itself was written in a short period.
- **Week 49 adds no new features** apart from Story 2.7b, which came out of the Epic 3 review. It is review and process work: every finding is checked against the code and either fixed, with a test, or rejected with a reason ([code-review-epic-1.md](code-review-epic-1.md) – [code-review-epic-4.md](code-review-epic-4.md)).
- **A fifth to a third of the commits are session logs** (22 % in week 48, 33 % in week 49), one per AI session, which is what the grading guide asks for under criterion 1.

## What was written afterwards

To be open about it: some of the process evidence was put together after the work it describes.

- **Prompts before 2026-11-30.** Session logs from before [PR #72](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/72) only summarise the request. The verbatim prompts from that period were extracted from the local Claude Code transcripts on 2026-12-03 – 12-06 and are stored as a separate archive at the top of each `promptlogg.md`. The session logs themselves were not changed.
- **AI-steering examples** ([Caroline](ki-styring-caroline.md), [Emilie](ki-styring-emilie.md), [Knut](ki-styring-knut.md)) were collected on 2026-12-03 – 12-06 from the logs, prompts and reviews. Each example has the date it happened and a link to the log, commit or PR where it can be checked.
- **Retrospectives** for all four epics were run on 2026-12-04 – 12-06, after the code review of each epic, not right after each epic was built.

The plan documents were made before the code and kept up to date while it was built: the PRD went from v0.1 (2026-10-11) to v1.7 (2026-12-04), and `epics.md` changed on four dates between 2026-11-18 and 2026-12-04.
