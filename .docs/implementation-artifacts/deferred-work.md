- source_spec: `.docs/implementation-artifacts/spec-1-1-runnable-project-skeleton.md`
  summary: Add a CI workflow (GitHub Actions) that runs lint, format check, typecheck, Vitest and Playwright on every pull request.
  evidence: `.github/` does not exist; checks run only by hand, so nothing enforces "ESLint + Prettier pass before every PR" (epic context) or gives PR evidence for the process criteria. Not part of Story 1.1's acceptance criteria.
  resolved: 2026-11-25, PR #28 added `.github/workflows/ci.yml`; it now also runs `docker compose up` as the examiner does (Epic 1 retro action 3, 2026-12-12).

- source_spec: `.docs/implementation-artifacts/spec-1-2-register-log-in-and-log-out.md`
  summary: Limit login and registration attempts (for example 5 failures per email and IP in 15 minutes, «For mange forsøk. Prøv igjen om litt.») before the app is published in Story 1.6.
  evidence: Better Auth runs its rate limiter only in its HTTP router (`onRequestRateLimit` in `better-auth/dist/api/index.mjs`); Story 1.2 calls `auth.api.*` from Server Actions, so password guessing is unlimited. Deferred by Knut on 2026-11-25 as a documented tradeoff. Not built in Story 1.6 (decision 2026-11-26): kept as a known limit in the README.
  decision: Group meeting 2026-12-12 (`.docs/mote-2026-12-12.md`, point 3): stays out of v1, listed with the other known limits in README «Kjente begrensninger».

- source_spec: `.docs/implementation-artifacts/spec-1-6-publish-the-app.md`
  summary: Confirm on the published URL that registration and login work with the Better Auth base URL from `resolveBaseUrl` (Story 1.6 added the fallback to `VERCEL_PROJECT_PRODUCTION_URL`).
  evidence: The code path is unit-tested, but only the published app proves it. Settled by the manual check in Story 1.6.
  resolved: 2026-12-12, manual case M10 against production passed registration, login and login after deletion (`.logs/emilie-tingstad/978-2026-12-12-17-15-41-manuell-test-m6.md`).

- source_spec: `.docs/implementation-artifacts/spec-1-4-try-the-demo.md`
  summary: Limit how many demo users can be created (per IP, or a global cap) before the app is published in Story 1.6, alongside the login rate limit.
  evidence: `startDemoAction` creates a user, account, session and profile row on every POST; the double-click guard is client-only, so a script (or a no-JS double press) can grow the `user` table without bound for 24 h at a time. Same root cause as the deferred login limit: `auth.api.*` from Server Actions bypasses Better Auth's HTTP rate limiter.
  decision: Group meeting 2026-12-12 (point 3): stays out of v1, listed in README «Kjente begrensninger».

- source_spec: `.docs/implementation-artifacts/spec-1-5-delete-my-account.md`
  summary: Add a test that a failed account deletion shows its error message (`role="alert"`) inside the dialog and keeps the dialog open.
  evidence: `tests/integration/account-deletion.test.ts` checks only the action's `{ ok: false }` result; no e2e or component test renders `DeleteAccountButton` on the failure path, because the repo has no component-test harness and a DB failure cannot be injected into the production build. Removing the `{error ? ...}` block would ship green.
  decision: 2026-12-13, Knut: Epic 1 retro action 2 is not done before submission. Kept as known technical debt; `tests/ui` now exists, so the test can be written there later.

## Deferred from: epic retrospectives (2026-12-13)

- source_spec: `.docs/implementation-artifacts/epic-1-retro-2026-12-05.md`
  summary: Move a persistent alert component (the `FormAlert` pattern: container always on the page, content swapped) to `src/shared/ui`, and use it in `coach-chat.tsx`, `proposal-card.tsx` and `swap-offer.tsx` (Epic 1 retro action 1, F1; Epic 3 retro F7 adds `exercise-logger.tsx`, `finish-form.tsx` and `run-logger.tsx`).
  evidence: `FormAlert` lives in `src/features/account/components/form-alert.tsx`, which other slices may not import, so each screen hand-rolls its own `role="alert"`. In the three coach components the alert only renders when there is an error, which screen readers announce less reliably.
  decision: 2026-12-13, Knut: not refactored before submission. Kept as known technical debt.

- source_spec: `.docs/implementation-artifacts/epic-3-retro-2026-12-06.md`
  summary: Keep one copy of the session, weekday, status and effort labels and use it in `history-view.tsx`, `summary.ts` and `finish-form.tsx` (Epic 3 retro action 1, F6).
  evidence: `SESSION_NAMES` and `DAY_NAMES` exist in `src/features/plan/view.ts` and again in `src/features/logging/components/history-view.tsx`; effort labels in `history-view.tsx` and `finish-form.tsx`. A renamed session type would change Uke but not Historikk.
  decision: 2026-12-13, Knut: not refactored before submission. Kept as known technical debt.

## Deferred from: code review of Epic 4 / spec-4-1 to spec-4-5 (2026-11-29)

- source_spec: `.docs/implementation-artifacts/spec-4-1-talk-to-the-coach.md`
  summary: A coach message left `pending` by a server crash can never be retried; treat `pending` older than about 2 minutes as `failed` in `claim`.
  evidence: `claim` in `src/features/coach/chat.ts` only takes over `failed` rows, so the request id returns `busy` for good. Rejected once in the spec's own triage; exceptions without a crash are fixed in the Epic 4 review patch. See [code-review-epic-4.md](code-review-epic-4.md).
  decision: 2026-12-14, group: not done before submission. Kept as a known limitation.

- source_spec: `.docs/implementation-artifacts/spec-4-3-approve-or-reject-a-proposal.md`
  summary: Approval and the swap offer read logged sessions with `getDb()` outside the approval transaction, so a session logged in between may be missed (AD-8). Unverified, medium if real.
  evidence: `compute` in `src/features/plan/changes.ts` calls `getLoggedSlotIds` and `getExcludedDays` without `tx`. Settle with a test that logs a session during an approval, or let logging lock `plan_week`.
  decision: 2026-12-14, group: not done before submission. Kept as a known limitation.

- source_spec: `.docs/implementation-artifacts/spec-4-1-talk-to-the-coach.md`
  summary: Messages over the daily limit are still stored (user message plus limit reply), so the limit stops provider calls but not database writes.
  evidence: `claim` inserts before `countCoachMessage` in `src/features/coach/chat.ts`. Same root cause as the deferred Epic 1 rate limiting.
  decision: Group meeting 2026-12-12 (point 3): stays out of v1, listed in README «Kjente begrensninger».

## Deferred from: code review of Epic 2, part 1 (2026-12-03)

- source_spec: `.docs/implementation-artifacts/spec-2-6-edit-my-profile-and-running-goal.md`
  summary: A longest run lowered after the week's last easy short run (or after a logged long run) leaves no run planned from the new profile; the next week copies the old distance, and `progressRuns` never lowers a distance, so it can exceed the R7 limit.
  evidence: `generateNextWeek` copies `earlierRuns.findLast(...)` in `src/shared/engine/plan.ts`. Found while fixing the review findings; needs a decision: copy and cap at the limit, or use the starting distance. See [code-review-epic-2.md](code-review-epic-2.md).
  decision: Group meeting 2026-12-12 chose the starting distance from the new profile, then changed it the same evening to a known limit in v1: the engine cannot tell that the longest run was lowered without a new column (`profile.longest_run_changed_on`) and migration, and comparing with the profile value would reset normal progression. Listed in README «Kjente begrensninger» (GH-120).

## Deferred from: code review of Epic 2, part 2a (2026-12-03)

- source_spec: `.docs/implementation-artifacts/spec-2-3-see-this-weeks-plan.md`
  summary: Nothing checks that an empty first week shows «Ingen økter igjen denne uka …» and no counter.
  evidence: The Epic 2 e2e check `getByText(/^0 av d+ økter$/)` was missing its backslash and could never fail. The branch is no longer exercised in `tests/e2e/uke.spec.ts` on `main`, and the weekday cannot be controlled from e2e. Belongs with part 2b (tests). See [code-review-epic-2.md](code-review-epic-2.md).
  resolved: part 2b (2026-12-03), `tests/ui/week-view.test.ts` renders `WeekView` for an empty first week and checks the line and the missing counter.

- source_spec: `.docs/implementation-artifacts/spec-2-7b-r13-load-guidance.md`
  summary: Ingen test går gjennom øvelsessiden (`page.tsx`) og sjekker at «I forrige program: …» faktisk vises i et nytt program.
  evidence: Motor, `getSession` og `ExerciseLogger` er testet hver for seg, men koblingen i `src/app/(okt)/okt/[slotId]/[exerciseId]/page.tsx` er bare to linjer uten test. En E2E-test må føre en bruker til uke 9 med injisert dato. Gjort mindre risikabelt ved at `guide`-propen nå er påkrevd, så en glemt prop gir typefeil.
  covered_manually: code review of Story 2.7b (2026-12-04) added step 2 to case M6 in [manuell-testplan.md](manuell-testplan.md), which checks the guidance on the real page until an E2E test can reach week 9.
  decision: 2026-12-14, group: not done before submission. Kept as a known limitation.

## Deferred from: code review of Epic 3 del 2 (2026-12-04)

- source_spec: `.docs/implementation-artifacts/code-review-epic-3.md`
  summary: Feilgrenene i loggehandlingene (`unauthorized` og lagringsfeil i `logSetAction`, `removeSetAction`, `saveRunAction` og `finishSessionAction`) kjøres ikke av noen test.
  evidence: Verification Gap fant ingen test som importerer `src/features/logging/actions.ts` uten å mocke den. Omslagene er tynne, og funksjonene under er godt testet. Passer i del 4 (testene), for eksempel i stil med `tests/integration/signed-in-actions.test.ts`.
  resolved: del 4 (2026-12-04), `tests/integration/signed-in-actions.test.ts` tester `unauthorized` og lagringsmeldingen for alle fire handlingene.

## Deferred from: code review of Epic 3 del 3 (2026-12-04)

- source_spec: `.docs/implementation-artifacts/code-review-epic-3.md`
  summary: «Bra jobba, [navn]!» (`getDisplayName`) er aldri testet med et navn.
  evidence: Demobrukere og integrasjonstestene har tomt navn, og E2E matcher bare `/^Bra jobba/`. Kosmetisk.
  resolved: del 4 (2026-12-04), `tests/integration/auth.test.ts` tester trimmet navn, tomt navn, bare mellomrom og ukjent bruker.
- source_spec: `.docs/implementation-artifacts/code-review-epic-3.md`
  summary: E2E-testene av pop-upen og konfettien hoppes over onsdag og søndag (styrke) og tirsdag og torsdag (løping).
  evidence: `tests/e2e/strength-log.spec.ts:39` og `tests/e2e/run-log.spec.ts:56`. Krever en måte å sette klokka i demo-seeden.
  resolved: del 4 (2026-12-04), `tests/ui/run-logger.test.ts` og `tests/ui/finished-popup.test.ts` tegner Løpelogg, pop-upen og konfettien hver dag. E2E-testene hoppes fortsatt over de dagene ingen demoprofil har økt.
- source_spec: `.docs/implementation-artifacts/code-review-epic-3.md`
  summary: Ikke etterprøvd (medium hvis det stemmer): «Sett N logget. Neste!» som følger med til neste kort, står i en `role="status"` som er fylt allerede når den vises, og leses kanskje ikke opp.
  evidence: Må sjekkes med NVDA eller VoiceOver. Rettes eventuelt ved å sette teksten etter at kortet er vist.
  decision: 2026-12-14, group: not done before submission. Kept as a known limitation.
- source_spec: `.docs/implementation-artifacts/spec-4-5b-demo-coach-understands-more.md`
  summary: Integrasjonstesten «logSets stores nothing when one set is wrong» feiler: en avvist `logSets` legger igjen en rad i `session_log`.
  evidence: Funnet 2026-12-06 mot compose-databasen (`tests/integration/logging.test.ts:296`, venter `[]`, får én rad). `logSets` kom med PR #102 og berøres ikke av Story 4.5 (del 2). Ikke etterprøvd mot `main` alene, og ikke sjekket om CI kjørte testen.
  resolved: 2026-12-14, the test passes on `main`: CI run 49366097025 (merge of #144) ran `tests/integration/logging.test.ts` with all 38 tests green (666 passed, 1 skipped in total).

- source_spec: `.docs/implementation-artifacts/spec-1-2-register-log-in-and-log-out.md`
  summary: Tab labels break mid-word at 320 px width with 200 % text: «Coach» becomes «Coac / h» without a hyphen, and «Historikk» takes three lines («His- / to- / rikk»).
  evidence: Measured 2026-12-13 with Playwright on the Docker build (demo profile A, root font size 200 %). `src/shared/ui/tab-bar.tsx` uses `hyphens-auto [overflow-wrap:anywhere]`, so long words wrap inside the 80 px tabs. The page does not scroll sideways and every label stays visible.
  decision: 2026-12-13, Knut: kept as a known limitation; no change before submission.
  resolved: 2026-12-13, Knut reversed the decision the same evening. When the four labels do not fit, the tabs form a 2 × 2 grid instead of breaking words (container query in em, so it follows the text size). E2E test in `tests/e2e/auth.spec.ts` ([GH-135](https://github.com/IBE160-2026/G83-aardal-grundekjon-tingstad/issues/135)).
