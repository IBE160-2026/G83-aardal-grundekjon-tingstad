"use client";

import Link from "next/link";
import { startTransition, useRef, useState } from "react";

import { Button, buttonClass } from "@/shared/ui/button";
import { ErrorIcon } from "@/shared/ui/input-field";

import { approveProposalAction, rejectProposalAction } from "../actions";
import type { ChatProposal } from "../chat";
import { CHAT_MESSAGES } from "../text";

// proposal-card (Story 4.2 and 4.3, FR11, FR15, UX-DR23): «Forslag: endringer» with only the
// changed lines, each «før → etter» in text, and «Avvis» / «Godkjenn». Both buttons are disabled
// at once when either is pressed (NFR9). Approved: «Godkjent ✓» (announced), the lines kept and
// «Se dagens økt» as the only primary button. Rejected: a muted line. Stale: a clear message.

const FAILED = CHAT_MESSAGES.failed;
export const REJECTED_TEXT = "Avvist. Planen er uendret.";
export const STALE_TEXT =
  "Planen er endret siden forslaget ble laget, så det er ikke brukt. Send meldingen på nytt.";

type Props = {
  proposal: ChatProposal;
  /** Today's session slot in the current plan, for «Se dagens økt»; null when there is none. */
  todaySlotId: string | null;
};

export function ProposalCard({ proposal, todaySlotId }: Props) {
  const [status, setStatus] = useState(proposal.status);
  const [slotId, setSlotId] = useState(todaySlotId);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const headingId = `proposal-${proposal.id}`;

  function decide(action: typeof approveProposalAction) {
    // A second press, on either button, while one is on its way does nothing (NFR9).
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    startTransition(async () => {
      try {
        const result = await action(proposal.id);
        if (result.ok) {
          setStatus(result.data.status);
          if (result.data.todaySlotId !== null) setSlotId(result.data.todaySlotId);
        } else {
          setError(FAILED);
        }
      } catch {
        setError(FAILED);
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    });
  }

  if (status === "rejected") {
    return <p className="max-w-[85%] self-start text-body text-text-muted">{REJECTED_TEXT}</p>;
  }

  const approved = status === "approved";
  return (
    <section
      aria-labelledby={headingId}
      className={`flex w-full max-w-[85%] flex-col gap-3 self-start rounded-lg border-2 bg-surface px-4 py-3 text-text ${
        approved ? "border-success" : "border-accent"
      }`}
    >
      <h2 id={headingId} className="text-label text-text">
        Forslag: endringer
      </h2>
      <ul className="flex flex-col gap-1">
        {proposal.lines.map((line, index) => (
          <li key={index} className="text-body [overflow-wrap:anywhere]">
            {line}
          </li>
        ))}
      </ul>

      {approved ? (
        <>
          <p role="status" className="text-label text-success">
            Godkjent ✓
          </p>
          <Link href={slotId ? `/uke/${slotId}` : "/uke"} className={buttonClass("primary")}>
            Se dagens økt
          </Link>
        </>
      ) : null}

      {status === "stale" ? (
        <p role="status" className="text-body text-text">
          {STALE_TEXT}
        </p>
      ) : null}

      {status === "pending" ? (
        <>
          {error ? (
            <p role="alert" className="flex items-start gap-2 text-meta text-error">
              <ErrorIcon />
              <span>{error}</span>
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3 [&>*]:min-w-[8rem] [&>*]:flex-1">
            <Button
              variant="secondary"
              pending={pending}
              onClick={() => decide(rejectProposalAction)}
            >
              Avvis
            </Button>
            <Button pending={pending} onClick={() => decide(approveProposalAction)}>
              Godkjenn
            </Button>
          </div>
        </>
      ) : null}
    </section>
  );
}
