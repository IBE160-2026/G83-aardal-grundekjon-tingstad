# Epic 3 Context: Log sessions and see progress

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The user logs strength sessions set by set and runs as distance and time, finishes each session with a perceived effort, gets a summary with feedback, and sees a history of logged sessions. Next week's plan builds on what was actually logged, so progression follows the user instead of a fixed schedule. This is where the plan from Epic 2 meets real training data.

## Stories

- Story 3.1: Log a strength session
- Story 3.2: Log a run
- Story 3.3: Finish a session
- Story 3.4: Next week builds on my logs
- Story 3.5: See previous and recommended load, and pace
- Story 3.6: The finished-session popup
- Story 3.7: Training history
- Story 3.8: Confetti when a session is finished (should-have)

## Requirements & Constraints

- Strength: sets are logged one at a time with load and reps, adjusted with − and + or typed in. A set can be removed, and 0 reps is allowed for a set that was not done. When all sets of an exercise are logged, the app moves on to the next exercise. The user chooses the order of the exercises.
- Running: the user logs distance (km) and time (min:sec).
- After «Fullfør økt» the user picks a perceived effort once per session (Lett, Passe, Tung, with fixed anchor texts) and can add a note, and the session is locked. A started session that is not finished counts as finished at midnight (Europe/Oslo) at the end of the day it was started, without effort or note.
- An active session is restored from the database when the user leaves and comes back: the same session, exercise and set.
- All input is validated on the server. Repeating an action has no extra effect. Negative or non-numeric values give a plain-text error under the field, linked to it.
- Progression rules live in the engine: R6 strength (load +up to 10 % in 0.5 kg steps or +1 rep, bodyweight +1 rep up to 20), R7 running (weekly distance at most +10 %, per run type, fast short run fixed), and R12 step back after two hard or incomplete results in a row.
- The Uke counter «X av Y økter» counts finished sessions. The new-week banner disappears after the first logged session of the week.
- Bokmål UI (the motivational quotes after a session are English and marked `lang="en"`), WCAG 2.2 AA in both themes, layouts that work at 320 px and 200 % text, and no motion with reduced motion.

## Technical Decisions

- The `logging` slice owns session log (status `in_progress` or `finished`, effort, note), set log and run log. It may import only `plan.api`; plan reads logs through `logging.api`.
- Logs reference the session slot, never a plan version. There is one session log per slot and one set log per (session log, exercise, set number), enforced by unique keys. Repeating a request returns the existing row. A finished log rejects changes on the server. A slot that is logged or lies in the past is never changed by a new plan version.
- «Finished at midnight» is a read-time rule computed by the engine from the logged day and today's date. There is no background job and no write on page render.
- Each set is saved when it is logged, so an active session is restored from the database.
- The engine computes progression, session status and "running goal reached" from logs passed in as plain data. `plan.api.recordFinishedSession` is called by logging when a session is finished.
- Every new table carries the user id with `ON DELETE CASCADE`, and the account-deletion test must cover it.
- Writes happen only in server actions of the owning slice, validated with Zod, with the user id taken from the session.

## UX & Interaction Patterns

- Øktoversikt lists all exercises of today's strength session as `exercise-row` with status «○ Ikke startet», «◐ N av M sett» or «✓ Ferdig» (icon and text), in free order, with «Fullfør økt» and no extra confirmation when sets are missing. The tab bar is hidden while a session is logged.
- `exercise-card`: name, «Sett N av M», «Forrige / Anbefalt» in accent (only when the exercise was logged before), steppers, «Logg sett», the announcement «Sett N logget. Neste!», and the logged sets (tap to edit, ✕ to remove, only while the session is active). A one-time hint shows the first time an exercise is logged. The save error is «Kunne ikke lagre settet. Prøv igjen.» and the values stay.
- Stepper: − value +, steps of 0.5 kg, 1 rep, 0.1 km and 5 s, direct typing, prefilled with the recommended load when there is one. 56 px buttons stay on one line at 200 % text, and the value field shrinks first. Labels read like «Øk vekt med 0,5 kilo».
- Løpelogg is one screen with Distanse and Tid. Fullfør økt has three effort cards and an optional note. `popup-done` shows a summary, a motivational message, a quote and the next session.

## Cross-Story Dependencies

- 3.1 creates the logging tables and the set-logging flow. 3.2 adds run logs. 3.3 finishes and locks a session and calls `plan.api.recordFinishedSession`.
- 3.4 feeds logs into the Epic 2 engine (`generateNextWeek` takes logs, and `chooseRenewal` passes logged loads). 3.5 shows the previous and recommended values from the plan. 3.6 and 3.8 build on the finished session. 3.7 lists finished sessions.
- Story 2.6 replanning must leave logged slots from today untouched once logs exist.
