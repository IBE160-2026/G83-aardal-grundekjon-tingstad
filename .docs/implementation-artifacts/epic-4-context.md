# Epic 4 Context: Adapt the week with the coach

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The user tells the coach in free text about changes in the week (days that do not fit, low energy, a time limit, a closed gym), and gets a validated proposal to approve or reject. Pain and symptoms get a fixed, safe reply and never a medical answer. The code decides, the language model proposes, the user approves: nothing in the plan changes without the user seeing it. Every scenario must also work without an API key, through recorded demo replies.

## Stories

- Story 4.1: Talk to the coach
- Story 4.2: The coach proposes a valid change
- Story 4.3: Approve or reject a proposal
- Story 4.4: Pain and injury get a safe reply
- Story 4.5: Coach scenarios work in demo mode

## Requirements & Constraints

- Free-text chat only, no quick-reply buttons. Telling the coach about low energy or a time limit is the only way those enter the app (R8: one set fewer per exercise, or a 25 % shorter run, for that session only).
- A proposal is validated against R1–R14 before it is shown. A rule break is discarded with an explanation from code, and the plan stays unchanged.
- The proposal card shows only the changed lines as «X → Y». Approving creates a new plan version; rejecting changes nothing. Double clicks, double approvals and proposals based on an older version have no extra effect (stale proposals are rejected clearly).
- Pain, injury and acute symptoms get the fixed R11 text verbatim; a swap is offered only for pain with a recognised body part that has exercises this week.
- Technical errors, timeouts, refusals and invalid model output give «Noe gikk galt. Planen er uendret.» with «Prøv igjen», and the plan is unchanged.
- Privacy: only the current message, the current plan version and the training profile fields (focus, goal, sessions per week, equipment, experience) are sent to the model. Never name, email, notes or chat history. Message contents are never written to application logs.
- The published site has a per-user daily message limit (default 20 per Europe/Oslo day) for non-demo users.
- Bokmål, du-form, WCAG 2.2 AA in both themes, 320 px and 200 % text, no motion with reduced motion.

## Technical Decisions

- `shared/coach-provider` exposes one interface with a Live and a Demo provider. Demo users always get Demo; other users get the provider from `COACH_MODE` (`live` or `demo`). Only Live talks to the model, through `@anthropic-ai/sdk`, with the model id from configuration (default `claude-haiku-5-5`). It asks for a structured result with a JSON schema, checks `stop_reason` before reading content, and validates the result with Zod.
- The Demo provider matches the normalised message against keyword rules in `data/coach-demo/`, one file per scenario. Recordings hold plan changes as intents, never slot or exercise ids. An unmatched message gets a fixed demo reply.
- The engine owns a closed set of plan changes (exclude days, move, drop, reduce (R8), swap exercise, swap to bodyweight). The model never supplies numbers or ids. Proposal status: `pending`, `approved`, `rejected`, `stale`, `discarded`. Approval is one transaction in coach that calls `plan.api.applyChanges`, which checks the base version.
- `classifyMedical` in `coach` runs before any provider, as a deterministic match against Norwegian word lists. A model result with `medicalCondition: true` is dropped.
- Ownership: `coach` owns coach messages and change proposals; `account` owns the coach usage counter; `plan` owns the day exclusion table. `coach` may import `plan.api`, `profile.api` (read) and `account.api` (usage).
- Every new table carries the user id with `ON DELETE CASCADE`, and the account-deletion test is extended for it. Writes happen in server actions of the owning slice, validated with Zod, with the user id from the session.

## UX & Interaction Patterns

- `chat-bubble-user` right-aligned in primary; `chat-bubble-coach` left-aligned, surface with border, max 85 % width; a calm thinking indicator in a coach bubble while waiting, with sending disabled. New replies and «Godkjent ✓» are announced to screen readers. Input text is kept when switching tabs.
- `chat-bubble-pain`: background surface, muted border, no accent, no exclamation marks, with «Nei» / «Ja, bytt» as secondary buttons when the swap is offered.
- `chat-bubble-error`: surface, 2 px error border, error icon and the heading «Noe gikk galt», `button-text` «Prøv igjen». Calm, not alarming.
- `proposal-card` «Forslag: endringer» with «Avvis» and «Godkjenn» (disabled once pressed); approved becomes «Godkjent ✓» with «Se dagens økt» as the only primary button; rejected becomes the muted line «Avvist. Planen er uendret.».
- The coach's time-limited reply: «Greit! Her er et forslag:».

## Cross-Story Dependencies

- 4.1 builds the chat, the provider interface, the message table, the usage counter and the error path. 4.2 adds plan changes in the engine, proposals and the proposal card. 4.3 adds approve and reject on top of 4.2. 4.4 adds `classifyMedical` before the provider and the swap offer (uses 4.2 and 4.3). 4.5 records all Appendix C scenarios and tests them against the engine.
- Epic 2/3: next week must read the unreduced content when R8 reductions exist, and logged or past slots are never changed by a new version.
