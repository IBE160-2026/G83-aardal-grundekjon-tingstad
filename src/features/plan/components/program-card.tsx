"use client";

import { useActionState } from "react";

import { Button } from "@/shared/ui/button";

import { chooseProgramAction } from "../actions";
import { PROGRAM_CARD_TEXT } from "../view";

// program-card from DESIGN.md (UX-DR12): like the banner, 2 px accent border, `lg` radius and
// padding 5, with «Ja, nytt program» (primary) and «Fortsett med dette» (secondary) and no close
// button. Shown in week 9 of a strength program in place of the new-week banner (Story 2.7, R13).
// A form with two submit buttons, so it also works without JavaScript.

export function ProgramCard() {
  const [message, formAction, pending] = useActionState(chooseProgramAction, null);
  return (
    <section
      role="note"
      aria-label="Nytt program"
      className="flex flex-col gap-4 rounded-lg border-2 border-accent bg-surface p-5"
    >
      <p className="flex items-start gap-3 text-body text-text">
        <span aria-hidden="true" className="text-title text-accent">
          ✦
        </span>
        <span className="min-w-0 flex-1">{PROGRAM_CARD_TEXT}</span>
      </p>
      <form action={formAction} className="flex flex-col gap-3">
        <Button type="submit" variant="primary" name="answer" value="new" pending={pending}>
          Ja, nytt program
        </Button>
        <Button type="submit" variant="secondary" name="answer" value="continue" pending={pending}>
          Fortsett med dette
        </Button>
      </form>
      <p role="alert" className="text-label text-error empty:hidden">
        {message}
      </p>
    </section>
  );
}
