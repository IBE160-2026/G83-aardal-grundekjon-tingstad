---
title: 'Story 3.8: Confetti when a session is finished (should-have)'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '1650f325b3ed31d16292caa2432c2bb2154369fc'
route: 'oneshot'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Finishing a session gives a summary (3.6), but no small celebration (FR17, should-have, UX-DR29).

**Approach:** The finished-session popup gets a purely decorative confetti layer behind its content, built with CSS only (no new dependency). It plays once when reduced motion is off. It is `aria-hidden`, never covers or delays the content or «Ferdig» (`pointer-events: none`, behind the content), and shows nothing that is not also given as text. With reduced motion on, no confetti is rendered, and a calm static marker (an accent ✦) is shown instead. Dropping it changes nothing else, because the popup from 3.6 is complete without it.

</frozen-after-approval>

## Implementation Notes

- Liten endring uten åpne spørsmål og uten irreversible steg, så den gikk oneshot-veien.
- `src/features/logging/components/confetti.tsx`: 16 biter med faste plasseringer (likt på server og i nettleser), CSS-animasjonen `confetti-fall` i `globals.css` (1,6 s, én gang), `aria-hidden`, `pointer-events-none`, `-z-10` bak innholdet og `motion-reduce:hidden`. Det rolige merket ✦ vises bare med `motion-reduce:block`.
- `finished-popup.tsx` legger `<Confetti />` først i dialogen. Ingen ny avhengighet.
- E2E: konfettien vises (med `aria-hidden`) i hele styrkeøkta, og en ny test med redusert bevegelse viser bare det statiske merket og «Ferdig».
- Lokalt: lint, typesjekk, format, `next build` og 260 tester er grønne.

## Review Triage Log

Gjennomgang gjort av hovedagenten selv (ingen underagenter startet uten ønske fra brukeren).

- maybe-false: `-z-10` forutsetter at dialogen i top layer danner en egen stablingskontekst. Ellers kan konfettien havne bak dialogbakgrunnen og bli usynlig. Det avgjøres med et skjermbilde i nettleseren. Bare pynt, så det ville bare vært low, og det er avvist.
- low (avvist): bitene har faste farger og plasseringer i stedet for tilfeldige. Det er bevisst, så serveren og nettleseren gir samme HTML.
