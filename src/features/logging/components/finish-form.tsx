"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useId, useRef, useState } from "react";

import { Button } from "@/shared/ui/button";
import { ChoiceCard } from "@/shared/ui/choice-card";
import { FieldGroup } from "@/shared/ui/choice-group";

import { finishSessionAction } from "../actions";

// «Hvor anstrengende var økta?» (Story 3.3, UX-DR20, UX-DR11): three effort cards with the
// strength or running anchor text from EXPERIENCE.md, an optional note, and «Fullfør», which is
// unavailable until an effort is chosen. No extra confirmation when sets are missing.

type Effort = "easy" | "ok" | "hard";

const ANCHORS: Record<"strength" | "run", Record<Effort, string>> = {
  strength: {
    easy: "Jeg kunne gjort 4 eller flere reps til",
    ok: "Jeg hadde 2–3 reps igjen",
    hard: "Jeg hadde 0–1 reps igjen, eller teknikken røk",
  },
  run: {
    easy: "Jeg kunne prate i hele setninger",
    ok: "Jeg kunne prate i korte setninger",
    hard: "Jeg kunne bare sagt enkeltord",
  },
};
const NAMES: Record<Effort, string> = { easy: "Lett", ok: "Passe", hard: "Tung" };
const EFFORT_REQUIRED = "Velg hvor anstrengende økta var.";
const SAVE_FAILED = "Kunne ikke lagre økta. Prøv igjen.";
const MAX_NOTE = 500;

export function FinishForm({ slotId, kind }: { slotId: string; kind: "strength" | "run" }) {
  const [effort, setEffort] = useState<Effort | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const hintId = useId();
  const noteId = useId();

  function finish() {
    // «Fullfør» ignores presses until an effort is chosen (the hint says why).
    if (!effort) return;
    // A second press while the first is saving does nothing (NFR9).
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    startTransition(async () => {
      try {
        // On success the action opens the finished-session popup (Story 3.6) and never returns here.
        const result = await finishSessionAction({ slotId, effort, note });
        if (result && !result.ok)
          setError(result.code === "unexpected" ? SAVE_FAILED : result.message);
      } catch (caught) {
        unstable_rethrow(caught);
        setError(SAVE_FAILED);
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-gap-card">
      <h1 className="text-display text-text">Hvor anstrengende var økta?</h1>
      <FieldGroup legend="Anstrengelse">
        <div className="flex flex-col gap-2">
          {(Object.keys(NAMES) as Effort[]).map((value) => (
            <ChoiceCard
              key={value}
              name="effort"
              value={value}
              checked={effort === value}
              onChange={() => {
                setEffort(value);
                setError(null);
              }}
              className="min-h-tap-button"
            >
              <span className="flex flex-col gap-1">
                <span className="text-title">{NAMES[value]}</span>
                <span className="text-body">{ANCHORS[kind][value]}</span>
              </span>
            </ChoiceCard>
          ))}
        </div>
      </FieldGroup>
      <div className="flex flex-col gap-2">
        <label htmlFor={noteId} className="text-label text-text">
          Noe du vil huske? <span className="text-text-muted">(valgfritt)</span>
        </label>
        <textarea
          id={noteId}
          name="note"
          rows={3}
          maxLength={MAX_NOTE}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="rounded-md border border-text-muted bg-surface p-4 text-body text-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </div>
      <p id={hintId} role="alert" className="text-label text-error empty:hidden">
        {error}
      </p>
      <div className="flex-1" />
      {effort ? null : (
        <p className="text-label text-text-muted" id={`${hintId}-need`}>
          {EFFORT_REQUIRED}
        </p>
      )}
      <Button
        variant="primary"
        pending={pending || effort === null}
        aria-describedby={effort ? undefined : `${hintId}-need`}
        onClick={finish}
      >
        Fullfør
      </Button>
    </div>
  );
}
