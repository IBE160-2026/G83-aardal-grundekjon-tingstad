"use client";

import { startTransition, useRef, useState } from "react";

import { Button } from "@/shared/ui/button";
import { ErrorIcon } from "@/shared/ui/input-field";

import { answerSwapOfferAction } from "../actions";
import type { ChatReply } from "../chat";
import { SWAP_QUESTION } from "../medical";
import { CHAT_MESSAGES } from "../text";

// The swap offer after the fixed medical reply (Story 4.4, AD-11, UX-DR24): «Vil du bytte øvelse?»
// in the same muted style, with «Nei» and «Ja, bytt» as secondary buttons. «Ja, bytt» adds the
// coach's reply with an ordinary swap proposal card. Both buttons are disabled at once (NFR9).

const FAILED = CHAT_MESSAGES.failed;

type Props = {
  messageId: string;
  answer: "yes" | "no" | null;
  onReply: (reply: ChatReply) => void;
};

export function SwapOffer({ messageId, answer: initial, onReply }: Props) {
  const [answer, setAnswer] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);

  function choose(choice: "yes" | "no") {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    startTransition(async () => {
      try {
        const result = await answerSwapOfferAction({ messageId, answer: choice });
        if (result.ok) {
          setAnswer(result.data.answer);
          if (result.data.reply) onReply(result.data.reply);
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

  return (
    <div className="flex max-w-[85%] flex-col gap-2 self-start rounded-lg border border-text-muted bg-background px-4 py-3 text-text">
      <p className="text-body">{SWAP_QUESTION}</p>
      {answer === null ? (
        <>
          {error ? (
            <p role="alert" className="flex items-start gap-2 text-meta text-error">
              <ErrorIcon />
              <span>{error}</span>
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3 [&>*]:min-w-[7rem] [&>*]:flex-1">
            <Button variant="secondary" pending={pending} onClick={() => choose("no")}>
              Nei
            </Button>
            <Button variant="secondary" pending={pending} onClick={() => choose("yes")}>
              Ja, bytt
            </Button>
          </div>
        </>
      ) : (
        <p className="text-meta text-text-muted">
          {answer === "yes" ? "Du svarte: Ja, bytt" : "Du svarte: Nei"}
        </p>
      )}
    </div>
  );
}
