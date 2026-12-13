# AI steering – Knut Aardal

Examples of AI suggestions that Knut clarified, rejected or corrected (criterion 1, "traceable AI use"). Every prompt is quoted verbatim in [promptlogg.md](../../.logs/knut-aardal/promptlogg.md) or in the session log the example links to. Knut's own words are quoted in Norwegian, as typed. The AI suggestion is summarised briefly. The link under each example shows where it is traced further.

Compiled 2026-12-05 from Knut's session logs in [`.logs/knut-aardal/`](../../.logs/knut-aardal/), his prompt log and the code review files. The counterpart for Caroline is [ki-styring-caroline.md](ki-styring-caroline.md).

## Rejected

### 1. Energy level in the session log (2026-11-09)

- **AI suggested:** a scale (low/normal/high) logged after each session.
- **Knut chose:** energy is not logged after the session. The user can mention it voluntarily in the chat with the coach.
- **Trace:** PRD v0.7, [session log PRD v0.7](../../.logs/knut-aardal/996-2026-11-09-20-52-14-prd-v0-7.md), PR [#9](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/9).

### 2. Progression rules in the PRD (2026-11-09)

Four AI recommendations were replaced by Knut's own rules in the same session:

- **Weight steps:** AI suggested fixed steps per equipment type (barbell 2.5 kg, dumbbells 2 kg, machine 5 kg). Knut chose rounding to the nearest whole or half kilo.
- **Bodyweight exercises:** AI recommended +1 rep up to a cap and then a harder variant. Knut chose +1 rep only.
- **Fast short run:** AI recommended distance progression as for the other run types. Knut chose a fixed distance with a prompt to beat the time from the previous similar run.
- **Deviations from the brief:** AI proposed four deviations. Knut kept only one: the user chooses either running or strength.
- **Trace:** [session log PRD v0.7](../../.logs/knut-aardal/996-2026-11-09-20-52-14-prd-v0-7.md).

### 3. A session that is never finished (2026-11-18)

- **AI suggested:** a started session can be finished for the rest of the week and then counts as "not finished".
- **Knut:** «If the session is never finished, the session should auto finish at the end of that same day (at midnight).»
- **Result:** the midnight rule went into PRD v1.2 (FR7), the progression table and architecture decision AD-8 («can you update the midnight rule in the PRD.md as well?»).
- **Trace:** [session log epics v1](../../.logs/knut-aardal/995-2026-11-18-20-56-53-epics-og-stories-v1.md), commit `6889ddd`, PR [#15](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/15).

### 4. Five new design directions from Impeccable (2026-11-22)

- **AI suggested:** five new visual directions (O-kart, Timeplan, Kassettomslag, Grafittkonsoll, Kategoristandard).
- **Knut:** «Vi ønsker ikke å bruke noen av de nye forslagene, men vi vil beholde dagens design». He also asked to keep the SVGs and the assessment in the repo «slik at dette logges».
- **Result:** the current design (Pulsslag) was kept and recorded as a Brand Commitment in `PRODUCT.md`, so later Impeccable sessions improve it instead of replacing it.
- **Trace:** [session log Impeccable](../../.logs/knut-aardal/994-2026-11-22-19-30-30-impeccable-designforslag.md), PR [#16](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/16).

### 5. Six refinements to "forgot password" (2026-11-22)

- **AI suggested:** six refinements to Story 1.7 (sender domain, per-email limit, timing that reveals accounts, send errors, logging, sprint slot), and a `bmad-correct-course` run for the change.
- **Knut:** «jeg ønsker å flytte "glemt passord" til versjon 2 da vi ikke ønkser å kjøpe et e-post domene i v1». He chose a direct PR instead of `bmad-correct-course`.
- **Trace:** [session log forgot password to v2](../../.logs/knut-aardal/991-2026-11-22-20-55-00-glemt-passord-til-v2.md), PRD §6.

### 6. Splitting the specs (2026-11-25 – 2026-11-26)

- **AI suggested:** splitting the specs for Story 1.3 and 1.4 because they passed the token warning.
- **Knut:** «Hva betyr egentlig dette? 2300 tokens høres ikke mye ut?», then «behold hele specen».
- **Result:** the AI explained that the limit is a warning against context rot, not a technical limit. Both specs were kept whole.
- **Trace:** [session log Story 1.3](../../.logs/knut-aardal/987-2026-11-25-23-02-22-story-1-3-tema.md), [session log Story 1.4](../../.logs/knut-aardal/986-2026-11-26-09-14-11-story-1-4-demo.md).

### 7. Code review of Epic 2, where Knut chose differently (2026-12-03)

- **Finding 2, the fast run when the longest run changes:** AI suggested lowering it only when the longest run goes down. Knut chose a simpler rule: recompute on any change, up or down.
- **Finding 3, R3 across the week boundary:** AI suggested deferring the finding because the rule belongs in the PRD. Knut chose to fix it now: drop the Monday session in the first week with a new count if it trains a body part Sunday trained.
- **Trace:** [code-review-epic-2.md](code-review-epic-2.md) («Beslutning (Knut)»), [session log Epic 2 part 1](../../.logs/knut-aardal/981-2026-12-03-20-14-28-code-review-epic-2-del-1.md).

## Clarified

### 8. Three types of run (2026-11-09)

- **AI recommended:** keeping "one long run, the rest easy".
- **Knut clarified:** three run types: easy long run, easy short run and fast short run.
- **Trace:** PRD v0.7, [session log PRD v0.7](../../.logs/knut-aardal/996-2026-11-09-20-52-14-prd-v0-7.md).

### 9. What "full body" means (2026-11-09)

- **AI said:** profile B's "full body" choice clashes with a split plan.
- **Knut clarified:** full body means upper and lower body are trained during the week, not in every session.
- **Trace:** [session log PRD v0.7](../../.logs/knut-aardal/996-2026-11-09-20-52-14-prd-v0-7.md).

### 10. Should the coach define R4 itself? (2026-11-09)

- **Knut asked:** «Er R4 nødvendig eller er dette noe coachen kan definere selv?»
- **Result:** the AI argued why the template must live in code (the PRD principle, the teacher's feedback, testability, validation). R4 was kept but simplified. The question tested the rule; it was not accepted without asking.
- **Trace:** [session log PRD v0.7](../../.logs/knut-aardal/996-2026-11-09-20-52-14-prd-v0-7.md).

### 11. Confetti as its own requirement (2026-11-18)

- **AI did:** put confetti inside UX-DR21 (the finished-session pop-up).
- **Knut:** «2. SHould be a separate requirement».
- **Result:** UX-DR29 and a separate should-have Story 3.8 that can be dropped without changing anything else.
- **Trace:** [session log epics v1](../../.logs/knut-aardal/995-2026-11-18-20-56-53-epics-og-stories-v1.md).

### 12. Equipment for vertical pulls at home (2026-11-22)

- **AI pointed out:** vertical and horizontal pulls can hardly be done at home without equipment, and planned to let a fallback rule and Story 2.1 cover the gap.
- **Knut:** «Vi forutsetter at man har en stang, bordkant eller lignende for å utføre vertikalt drag også hjemme uten utstyr». The assumption went into R5 and Story 2.1.
- **Then:** the AI suggested an onboarding subtitle about the bar, and it was added (`07ffb1b`). Knut changed his mind: «jeg angrer, fjern underteksten "Du trenger en stang eller et solid bord for trekkøvelser" i onboardingen, men du kan forutsette at brukeren ahr dette tilgjengelig hjemme». It was reverted.
- **Trace:** [session log starting volume Story 2.2](../../.logs/knut-aardal/992-2026-11-22-20-17-23-startvolum-story-2-2.md), PR [#19](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/19).

### 13. Picking only some of the AI's points (2026-11-22)

- **AI found:** six further points to consider before Story 2.2.
- **Knut:** «ja, legg inn punkt 1, 2, 4 og 5 i PR-en». Points 3 and 6 were left out.
- **Trace:** [session log starting volume Story 2.2](../../.logs/knut-aardal/992-2026-11-22-20-17-23-startvolum-story-2-2.md).

### 14. The local secret and the teacher's instruction (2026-11-25)

- **AI asked:** how `BETTER_AUTH_SECRET` should be set up locally.
- **Knut:** «Foreleser har sagt at: "Alle API-nøkler (API keys) legges i en miljøfil (.env, environment file). Ved kjøring bare lokalt trengs kun en nøkkel til OpenRouter." Er det du spør om relatert til dette?»
- **Result:** compose got a fixed local default value, so the examiner does not have to create the secret. The question also exposed a mismatch with the architecture, which uses the Anthropic SDK.
- **Trace:** [session log Story 1.2](../../.logs/knut-aardal/988-2026-11-25-22-32-41-story-1-2-innlogging.md).

### 15. Explanations before deciding (2026-12-03)

- **Knut:** «kan du skrive dette svaret på norsk?» and «Hva anbefaler du? jeg forstår ikke helt pros and cons ved disse to valgene».
- **Result:** Knut decided finding D1 in Epic 2 part 2a only after a plain explanation of the trade-offs. He also had the review split into smaller parts («Split it into 2a and 2b») and run one epic at a time.
- **Trace:** [code-review-epic-2.md](code-review-epic-2.md), [session log Epic 2 part 2a](../../.logs/knut-aardal/980-2026-12-03-20-42-08-code-review-epic-2-del-2a.md).

## Corrected or stopped

### 16. Pushing more than asked (2026-09-17)

- **AI did:** pushed all folders, including the local BMAD and Claude installation, when asked to push the brief.
- **Knut:** «pushet du nå alle mappene til github? jeg trodde det bare var nødvendig å pushe brief.md?», then «Fjern .claude og _bmad, behold bare brief.md».
- **Result:** commit `0da7047` "Untrack local BMAD tooling, keep only project docs in the repo".

### 17. Merging without review (2026-10-31)

- **What happened:** the AI tried to merge PR #7 without review, and Claude Code stopped the attempt. Knut chose that someone else in the group should approve and merge it.
- **Trace:** [session log effort and progression](../../.logs/knut-aardal/997-2026-10-31-15-12-16-prd-anstrengelse-progresjon.md), PR [#7](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/7).

### 18. Order of PRs and sprint planning (2026-11-22)

- **Knut:** «Start med å pushe denne endringen, og så sjekke for andre punkter vi bør vurdere. Ikke push sprint-planleggingen enda», later «Bør vi ikke comitte og puche PR 19 opg PR 20, så skal vi gjøre sprintplanleggingen på nytt?»
- **Result:** the PRs for Story 2.2 and forgot password were merged first, and sprint planning was run again on top of them.
- **Trace:** [session log sprint planning](../../.logs/knut-aardal/993-2026-11-22-20-09-59-sprint-planning.md).

### 19. Language of documents (2026-12-04)

- **Knut:** «kun chaten skal være på norsk. Alle dokumentene, loggene og BMad-oppsettet skal utføres på engelsk».
- **Result:** the rule was saved for later sessions; this file follows it.
- **Trace:** [session log code review Story 2.7b](../../.logs/knut-aardal/978-2026-12-04-23-17-04-code-review-story-2-7b.md).

### 20. Logs must not look manipulated (2026-12-04)

- **AI suggested:** moving and unifying the prompt logs of all three members.
- **Knut:** «Dette vil vel ikke endre på selve loggene, kun legge de i samme mappe? Jeg ønsker ikke at selve loggene blir redigert», and «Jeg vil ikke at det skal se ut som at vi har forsøkt å manipulere noen av loggene, vil et da være uklokt å endre navn på filen?»
- **Result:** the logs were only moved, never edited, and the rename is visible as a pure rename in git.
- **Trace:** [session log unify prompt logs](../../.logs/knut-aardal/976-2026-12-05-00-10-00-unify-prompt-logs.md), PR [#90](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/pull/90).

## Examples from code and review

These are already in the session logs and code review files and are not repeated here:

- Story 1.1–1.5: the section «KI-forslag … avvist, rettet eller presisert» in each log under [`.logs/knut-aardal/`](../../.logs/knut-aardal/). Examples: TypeScript 7.0 in the architecture corrected to 6.0 after `npm view` showed the lint tooling did not support it; Better Auth's built-in `/delete-user` rejected because the UX dialog has neither password nor a fresh session; a dialog that could not be reopened after repeated Escape in Chrome.
- [code-review-epic-1.md](code-review-epic-1.md): 42 findings, 5 fixed, 34 rejected with reasons.
- [code-review-epic-2.md](code-review-epic-2.md): parts 1, 2a and 2b, with Knut's decisions marked «Beslutning (Knut)».
- [spec-2-7b-r13-load-guidance.md](spec-2-7b-r13-load-guidance.md) (Review Findings): 27 findings, 5 fixed, 22 rejected with reasons.
