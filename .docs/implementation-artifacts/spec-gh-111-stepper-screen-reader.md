---
title: 'GH-111: Screen reader announces the stepper value after − and +'
type: 'bugfix'
created: '2026-12-12'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Manual test M4 (NVDA 2026.3.2, Chrome, production) found that the − and + buttons of the stepper are «not read» (issue #111). The buttons already carry `aria-label` («Øk vekt med 0,5 kilo»), but pressing them changes the value silently: focus stays on the button and nothing announces the new value. UX-DR8 asks for «value read with unit».

**Approach:** Give `Stepper` a visually hidden polite live region that announces the field label and the new value after a − or + press (for example «Vekt (kg): 23»). Typing in the field does not announce, since the screen reader already echoes typed characters.

</frozen-after-approval>

## Implementation Notes

- Root cause could not be reproduced here without NVDA; the missing announcement is the gap against UX-DR8 that matches the observation. Re-test M4 with NVDA after merge.
- Files: `src/shared/ui/stepper.tsx`, `tests/ui/stepper.test.ts` (new), `tests/e2e/run-log.spec.ts`.
- Used `aria-live="polite"` + `aria-atomic` on a `sr-only` span instead of `role="status"`: `tests/e2e/strength-log.spec.ts:142` calls `page.getByRole("status")` unfiltered, and the logging screens already have their own status message.
- Checks: `npx vitest run` 475 passed (integration skipped, no local DB); `tsc --noEmit` and ESLint clean. The e2e test was extended but not run locally (needs the app, DB and a demo run day).
- Review: done inline by the main session (no subagent; the user had not asked for subagents).

## Review Triage Log

- Pressing − at 0 twice gives the same text, so the live region does not re-announce — low; the field label still reads 0 on focus, rare, not worth extra state. Rejected.
- The last announcement stays in the hidden region after the user types — low; a polite region is only read when its text changes, so it is not read again. Rejected.
- Root cause not confirmed with NVDA — maybe-false; settle by re-running M4 with NVDA after merge (tracked in the test form and issue #111).
