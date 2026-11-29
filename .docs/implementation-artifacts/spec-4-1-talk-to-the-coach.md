## Intent

**Problem:** The Coach tab is a placeholder. A user cannot tell the coach about their week, so there is no way in for energy, time or availability changes (FR9).

**Approach:** A free-text chat on the Coach tab. Each message goes through one provider interface in `shared/coach-provider` (Live with Claude, or Demo with recorded replies), the reply is stored and shown, and every failure leaves the plan unchanged. This story only talks: proposals and plan changes come in 4.2 and 4.3.

**Decisions (2026-11-29):** keep the whole story in one spec and one PR (about 2000 tokens, accepted). The chat remembers the conversation: the last 50 stored messages show when Coach opens, and the history is never sent to the model.

## Boundaries & Constraints

**Always:**
- **Tables (migration 0008, cascade from user):** `coach_message` (owned by `coach`: role `user` or `coach`, text, a client request id unique per user, created at) and `coach_usage` (owned by `account`: user id, Oslo day, count). The deletion test covers both.
- **Chat:** the Coach tab shows the stored messages (the last 50, oldest at the top) and an input with a send button. The user bubble is right-aligned; the coach bubble is left-aligned, max 85 % width, in an `aria-live="polite"` log. While waiting, a calm «Coachen tenker …» indicator shows in a coach bubble (no movement with reduced motion) and sending is disabled. The input text is kept when switching tabs (sessionStorage). No quick replies.
- **Server action `sendCoachMessage(requestId, text)`** in `coach`: Zod (1–1000 characters after trimming), the user id from the session. Repeating a request id returns the stored reply and calls nothing (NFR9).
- **Provider choice:** demo users always Demo; others get `COACH_MODE` (`live` or `demo`, default `demo`).
- **Live:** `@anthropic-ai/sdk`, model from `COACH_MODEL_ID`, a structured result `{ reply: string }` with a JSON schema, `stop_reason` checked before reading content, Zod validation, and a timeout. The request holds only the current message, the current plan week (dates, kinds, names, exercises, sets, reps, distances) and the training profile fields (focus, goal, sessions per week, equipment, experience). Nothing else, and no message text in logs.
- **Failure** (refusal, timeout, invalid content, API error): nothing is stored as a coach reply, and a `chat-bubble-error` shows «Noe gikk galt. Planen er uendret.» with «Prøv igjen», which resends the same request id once even when pressed several times.
- **Daily limit:** a non-demo user who has sent `COACH_DAILY_LIMIT` (default 20) messages that Oslo day gets the fixed reply «Du har brukt dagens 20 meldinger til coachen. Prøv igjen i morgen.» (with the configured number), and no provider is called. Demo users are not counted.
- **Demo provider (4.1):** no recordings yet, so every message gets the fixed reply «I demomodus svarer coachen med innspilte svar, og denne meldingen har ikke noe innspilt svar. Planen din er uendret.»
- Bokmål, design tokens, WCAG 2.2 AA in both themes, 320 px and 200 % text.

**Never:**
- No plan changes, proposals or proposal cards (4.2, 4.3), and no medical classification (4.4).
- No chat history, name, email or notes sent to the model, and no API key in the repository.
- No streaming.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Live reply | «Jeg er sliten i dag» | user and coach bubbles stored and shown | N/A |
| Demo user | any text, `COACH_MODE=live` | fixed demo reply, no SDK call | N/A |
| Repeat | same request id twice | one stored pair, one provider call | N/A |
| Refusal | `stop_reason: "refusal"` | error bubble, nothing stored as reply | «Prøv igjen» |
| Timeout / API error / invalid JSON | mocked SDK | error bubble | «Prøv igjen» |
| Over the limit | 21st message today | fixed limit reply, no call | N/A |
| Empty / too long | «   » or 1001 characters | plain-text error under the field | nothing sent |

</frozen-after-approval>

## Code Map

- `src/app/(app)/coach/page.tsx` -- the placeholder to replace with the chat (server page reads the messages, client component sends).
- `src/features/coach/api.ts` -- empty today. Add `actions.ts` (`sendCoachMessage`), `chat.ts` (store, idempotency, limit, provider choice, failure), `messages.ts` (list), `components/coach-chat.tsx`.
- `src/features/account/api.ts` -- add `usage.ts`: `countCoachMessage(userId, day, limit)` that increments atomically and says whether the message is allowed (`INSERT … ON CONFLICT DO UPDATE … RETURNING`).
- `src/shared/coach-provider/` -- `.gitkeep` only. Add `types.ts` (interface, request, result), `live.ts`, `demo.ts`, `index.ts` (`getCoachProvider({ isDemo })`).
- `src/shared/db/schema/` -- add `coach.ts` (both tables, `account` tables may live in `auth.ts` or `coach.ts`, export in `index.ts`), then `npm run db:generate` → `0008_*.sql`.
- `src/features/plan/api.ts` `getCurrentWeek`, `getSession`; `src/features/profile/api.ts` `getProfile` -- the plan week and training fields for the Live request.
- `src/shared/auth/session.ts` `withUser`, `isDemoSession`; `src/shared/lib/result.ts`; `src/shared/lib/dates.ts` `toOsloDate`.
- `eslint.config.*` -- boundaries: `coach` may import `plan.api`, `profile.api` and `account.api` (check the existing edges).
- `.env.example` -- already has `COACH_MODE`, `ANTHROPIC_API_KEY`, `COACH_MODEL_ID`, `COACH_DAILY_LIMIT`.
- Tests: `tests/coach/live-provider.test.ts` (payload fields, each failure type, mocked SDK), `tests/integration/coach.test.ts` (store, repeat, limit, demo), `tests/integration/account-deletion.test.ts` (both new tables), `tests/e2e/coach.spec.ts` (demo: send, reply, input kept across tabs, axe, 320 px).
- UX: `DESIGN.md` chat bubbles (L187–L210, L413–L416), `EXPERIENCE.md` L137–L141, L161, L165, `mockups/key-coach-varianter.html`.

## Tasks & Acceptance

**Execution:**
- [x] `package.json` -- add `@anthropic-ai/sdk` (1.9 per the architecture) -- AD-9
- [x] Schema + migration 0008 + deletion test -- AC 1
- [x] `shared/coach-provider` (types, Live, Demo, choice) + `tests/coach/live-provider.test.ts` -- AC 3, 4, 5
- [x] `account` usage counter, `coach` chat/messages/action + `tests/integration/coach.test.ts` -- AC 2, 5, 6
- [x] Coach page and `coach-chat.tsx` + `tests/e2e/coach.spec.ts` -- AC 2
- [x] README, `sensorveiledning-sporbarhet.md`, `sprint-status.yaml` -- CLAUDE.md

**Acceptance Criteria:**
- Given the migration, when a user is deleted, then their coach messages and usage rows are deleted
- Given the Coach tab, when I send a message, then my bubble shows right, the thinking indicator shows and sending is disabled, and the reply shows left and is announced
- Given a non-demo user and `COACH_MODE=live`, when a message is sent, then the request payload holds exactly the message, the plan week and the five training fields
- Given each failure type, when the reply is handled, then the error bubble shows and «Prøv igjen» resends once
- Given a demo user, when any message is sent, then the Demo provider answers, whatever `COACH_MODE` says
- Given the daily limit is reached, when another message is sent, then the limit reply shows and no provider is called

## Implementation Notes

- Implementert direkte av hovedagenten (ingen underagent).
- `@anthropic-ai/sdk` 1.9.0 (eksakt versjon, som i arkitekturen). Live bruker `messages.create` med `output_config.format` (JSON-skjema) og leser svaret selv, så `stop_reason` sjekkes før innholdet. Tidsavbrudd 20 s og høyst ett nytt forsøk i SDK-en. Feil logges bare med navn og status.
- Migrering `0008_coach_chat`: `coach_message` (rolle, tekst, `request_id` unik per bruker, status `pending`/`answered`/`failed`, `reply_to_id` med høyst ett svar) og `coach_usage` (bruker, dag, antall). Grensen telles i én `INSERT … ON CONFLICT DO UPDATE … WHERE count < limit`.
- «Mål» i forespørselen er løpemålet for løping og hovedfokuset for styrke, siden styrkeprofilen ikke har et eget mål.
- Grense- og demosvaret lagres som vanlige coach-svar, så et gjentak gir samme svar. En melding som står fast som `pending` (serveren døde midt i svaret) kan ikke sendes på nytt; brukeren skriver en ny.
- `tests/e2e/auth.spec.ts` forventet fortsatt plassholderen på Coach og er rettet (samme feil som rammet main i 3.7).
- Lokalt: lint, typesjekk, format, `next build` og 275 tester er grønne. Integrasjonstestene (`coach.test.ts`, slettetesten) og Playwright krever databasen og kjører i CI. Skjermen er ikke sjekket visuelt lokalt (ingen Docker på maskinen).

## Spec Change Log

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

| Funn | Verdikt | Bevis | Rute |
| ---- | ------- | ----- | ---- |
| Ved likt tidsstempel ville `desc(role)` vist coachens svar før brukerens melding | low | «coach» < «user», og listen snus etter sortering | patch: `asc(role)` som andre nøkkel |
| En melding som står fast som `pending` etter et serverkrasj kan aldri sendes på nytt | low | `claim` tar bare over `failed` | rejected nå: sjelden, og brukeren kan skrive en ny melding |
| Et nytt forsøk etter feil telles mot grensen igjen | low | `countCoachMessage` kjører for hvert forsøk | rejected: bevisst, kallet kan ha kostet tokens (Design Notes) |
| Tidsavbrudd på 20 s med ett nytt forsøk kan gi opptil ca. 40 s venting | low | `maxRetries: 1` | rejected: et nytt forsøk ved 5xx er nyttig, og tenkeindikatoren vises hele tiden |
| Integrasjonstestene og E2E er ikke kjørt lokalt | medium | ingen Docker på maskinen | defer til CI: må være grønne før merge |

## Design Notes

The stored chat is the user's own record; error bubbles are not stored, so a reload after an error shows only the user's message without a reply and the input can resend it. The limit is counted before the provider call, so a failing call still counts (it may have cost tokens).

## Verification

**Commands:**
- `npm run lint && npm run typecheck && npm run format:check && npm test && npx next build` -- expected: all pass
- CI: integration tests and Playwright -- expected: pass
