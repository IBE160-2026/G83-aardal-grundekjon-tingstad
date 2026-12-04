"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";

import { Confetti } from "./confetti";

// popup-done (Story 3.6, UX-DR21, UX-DR13): a modal with role and name that traps focus and never
// closes by itself. «Ferdig» and Escape go to Uke. Everything is text; the confetti behind it is only
// decoration (Story 3.8).

type Props = {
  heading: string;
  summary: string;
  message: string;
  quote: string;
  /** «Du klarte X km! …» when this run reached the running goal, else null. */
  goal: string | null;
  next: string;
};

export function FinishedPopup({ heading, summary, message, quote, goal, next }: Props) {
  const router = useRouter();
  // Replace, so Back from Uke does not open the popup and the confetti again.
  const done = () => router.replace("/uke");
  return (
    <Dialog open onClose={done} title={heading} description={summary}>
      <Confetti />
      <p className="rounded-md border-l-4 border-accent bg-surface py-2 pl-4 text-body text-text">
        {message}
      </p>
      {goal ? <p className="text-title text-text">{goal}</p> : null}
      <p lang="en" className="text-meta text-text-muted">
        {quote}
      </p>
      <p className="text-body text-text">{next}</p>
      <Button variant="primary" onClick={done}>
        Ferdig
      </Button>
    </Dialog>
  );
}
