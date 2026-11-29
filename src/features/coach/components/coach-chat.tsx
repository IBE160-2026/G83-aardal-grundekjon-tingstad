"use client";

import { Fragment, startTransition, useEffect, useRef, useState } from "react";

import { Button } from "@/shared/ui/button";
import { ErrorIcon } from "@/shared/ui/input-field";

import { sendCoachMessageAction } from "../actions";
import type { ChatMedical, ChatProposal, ChatReply } from "../chat";
import type { ChatMessage } from "../messages";
import { ProposalCard } from "./proposal-card";
import { CHAT_MESSAGES, MAX_MESSAGE_LENGTH } from "../text";
import { SwapOffer } from "./swap-offer";

// The coach chat (Story 4.1, FR9, UX-DR22, UX-DR24): free text only, the user's bubbles right in
// primary, the coach's left (max 85 %), a calm thinking indicator while the reply is on its way,
// and the error bubble with «Prøv igjen» when a reply fails. New replies are announced through
// the chat log. The text in the field is kept in sessionStorage, so it survives switching tabs.

const DRAFT_KEY = "flexpt-coach-draft";
const FIELD_ID = "coach-message";

type Bubble = {
  id: string;
  role: "user" | "coach";
  content: string;
  proposal?: ChatProposal | null;
  medical?: ChatMedical | null;
};
type Failed = { requestId: string; text: string };

function lastFailed(messages: ChatMessage[]): Failed | null {
  const last = messages.at(-1);
  return last?.role === "user" && last.status === "failed" && last.requestId
    ? { requestId: last.requestId, text: last.content }
    : null;
}

function readDraft(): string {
  try {
    return sessionStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeDraft(text: string) {
  try {
    if (text) sessionStorage.setItem(DRAFT_KEY, text);
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Storage can be off (private mode); the draft then lives only on this screen.
  }
}

export function CoachChat({
  initialMessages,
  todaySlotId,
}: {
  initialMessages: ChatMessage[];
  /** Today's session slot, for «Se dagens økt» on an approved card (Story 4.3). */
  todaySlotId: string | null;
}) {
  const [bubbles, setBubbles] = useState<Bubble[]>(() =>
    initialMessages.map(({ id, role, content, proposal, medical }) => ({
      id,
      role,
      content,
      proposal,
      medical,
    })),
  );
  const [failed, setFailed] = useState<Failed | null>(() => lastFailed(initialMessages));
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // The draft is restored after hydration, so the server and the first client render agree.
  useEffect(() => {
    if (fieldRef.current && !fieldRef.current.value) fieldRef.current.value = readDraft();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [bubbles, pending, failed]);

  function addReply({ id, content, proposal, medical }: ChatReply) {
    setBubbles((current) =>
      current.some((bubble) => bubble.id === id)
        ? current
        : [...current, { id, role: "coach", content, proposal, medical }],
    );
  }

  function send(requestId: string, text: string, isNew: boolean) {
    // A second press while one message is on its way does nothing (NFR9).
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setFailed(null);
    setFieldError(null);
    if (isNew) {
      setBubbles((current) => [...current, { id: requestId, role: "user", content: text }]);
      if (fieldRef.current) fieldRef.current.value = "";
      writeDraft("");
    }
    startTransition(async () => {
      try {
        const result = await sendCoachMessageAction({ requestId, text });
        if (result.ok) {
          addReply(result.data);
        } else if (result.fieldErrors?.text) {
          // Nothing was stored: the text goes back into the field with the message under it.
          setBubbles((current) => current.filter((bubble) => bubble.id !== requestId));
          if (fieldRef.current) fieldRef.current.value = text;
          writeDraft(text);
          setFieldError(result.fieldErrors.text);
          fieldRef.current?.focus();
        } else {
          setFailed({ requestId, text });
        }
      } catch {
        setFailed({ requestId, text });
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = fieldRef.current?.value.trim() ?? "";
    if (!text) {
      setFieldError(CHAT_MESSAGES.empty);
      fieldRef.current?.focus();
      return;
    }
    send(crypto.randomUUID(), text, true);
  }

  const errorId = `${FIELD_ID}-error`;

  return (
    <div className="flex flex-1 flex-col gap-gap-card">
      <div
        role="log"
        aria-live="polite"
        aria-label="Samtale med coachen"
        className="flex flex-col gap-3"
      >
        {bubbles.length === 0 && !pending ? (
          <p className="text-body text-text-muted">
            Fortell coachen hvordan uka di ser ut, for eksempel hvis du har lite tid eller energi.
          </p>
        ) : null}
        {bubbles.map((bubble) =>
          bubble.role === "user" ? (
            <p
              key={bubble.id}
              className="max-w-[85%] self-end rounded-lg bg-primary px-4 py-3 text-body whitespace-pre-wrap text-on-primary [overflow-wrap:anywhere]"
            >
              <span className="sr-only">Du: </span>
              {bubble.content}
            </p>
          ) : (
            <Fragment key={bubble.id}>
              {bubble.medical ? (
                // chat-bubble-pain (UX-DR24): muted, no accent, no exclamation marks, not red.
                <p className="max-w-[85%] self-start rounded-lg border border-text-muted bg-background px-4 py-3 text-body whitespace-pre-wrap text-text [overflow-wrap:anywhere]">
                  <span className="sr-only">Coachen: </span>
                  {bubble.content}
                </p>
              ) : (
                <p className="max-w-[85%] self-start rounded-lg border border-border bg-surface px-4 py-3 text-body whitespace-pre-wrap text-text [overflow-wrap:anywhere]">
                  <span className="sr-only">Coachen: </span>
                  {bubble.content}
                </p>
              )}
              {bubble.medical?.swapExercise ? (
                <SwapOffer
                  messageId={bubble.id}
                  answer={bubble.medical.answer}
                  onReply={addReply}
                />
              ) : null}
              {bubble.proposal ? (
                <ProposalCard proposal={bubble.proposal} todaySlotId={todaySlotId} />
              ) : null}
            </Fragment>
          ),
        )}
        {pending ? (
          <p
            role="status"
            className="max-w-[85%] self-start rounded-lg border border-border bg-surface px-4 py-3 text-body text-text-muted motion-safe:animate-pulse"
          >
            Coachen tenker …
          </p>
        ) : null}
        {failed && !pending ? (
          <div
            role="alert"
            className="flex max-w-[85%] flex-col items-start gap-1 self-start rounded-lg border-2 border-error bg-surface px-4 py-3"
          >
            <p className="flex items-start gap-2 text-label text-error">
              <ErrorIcon />
              <span>Noe gikk galt</span>
            </p>
            <p className="text-body text-text">Planen er uendret.</p>
            <Button variant="text" onClick={() => send(failed.requestId, failed.text, false)}>
              Prøv igjen
            </Button>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="mt-auto flex flex-col gap-3" noValidate>
        <div className="flex flex-col gap-1">
          <label htmlFor={FIELD_ID} className="text-label text-text">
            Melding til coachen
          </label>
          <textarea
            ref={fieldRef}
            id={FIELD_ID}
            name="text"
            rows={3}
            maxLength={MAX_MESSAGE_LENGTH}
            onInput={(event) => writeDraft(event.currentTarget.value)}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? errorId : undefined}
            className={`w-full min-w-0 rounded-md bg-surface px-4 py-3 text-body text-text ${
              fieldError ? "border-2 border-error" : "border border-text-muted"
            }`}
          />
          {fieldError ? (
            <p id={errorId} className="flex items-start gap-2 text-meta text-error">
              <ErrorIcon />
              <span>{fieldError}</span>
            </p>
          ) : null}
        </div>
        <Button type="submit" pending={pending}>
          Send
        </Button>
      </form>
    </div>
  );
}
