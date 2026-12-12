"use client";

import { useId, useState } from "react";

import { ErrorIcon } from "./input-field";

// stepper from DESIGN.md (UX-DR8): − value + on one line. The 56 px buttons keep their size and
// the value field shrinks first, also at 200 % text. The value can be typed (decimal comma or
// point). The buttons are labelled «Øk vekt med 0,5 kilo» / «Reduser reps med 1». An error shows
// under the field and is linked to it with aria-describedby. After a − or + press a hidden live
// region reads the new value with its label («Vekt (kg): 23»), since focus stays on the button
// (issue #111, UX-DR8 «value read with unit»). Typing is not announced: the screen reader echoes it.

type StepperProps = {
  /** The visible label, for example «Vekt (kg)». */
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  step: number;
  /** What the buttons say they change, for example «vekt» or «reps». */
  noun: string;
  /** The unit the buttons say, for example «kilo»; none for reps. */
  unit?: string;
  decimals?: boolean;
  error?: string;
  /** Reads the typed value as a number (default: a decimal number). Used for min:sec. */
  parseValue?: (value: string) => number | null;
  /** Writes a number back into the field (default: with `decimals`). */
  formatValue?: (value: number) => string;
  /** What one step is called on the buttons (default: the step and the unit). */
  stepLabel?: string;
  inputMode?: "decimal" | "numeric" | "text";
};

function parse(value: string): number | null {
  const text = value.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

function format(value: number, decimals: boolean): string {
  return decimals ? String(Math.round(value * 10) / 10).replace(".", ",") : String(value);
}

/** What the live region reads after a − or + press: «Vekt (kg): 23». */
export function stepAnnouncement(label: string, value: string): string {
  return `${label}: ${value}`;
}

export function Stepper({
  label,
  name,
  value,
  onChange,
  step,
  noun,
  unit,
  decimals = false,
  error,
  parseValue = parse,
  formatValue,
  stepLabel,
  inputMode,
}: StepperProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const stepText = stepLabel ?? `${format(step, decimals)}${unit ? ` ${unit}` : ""}`;
  const write = formatValue ?? ((n: number) => format(n, decimals));
  const [announcement, setAnnouncement] = useState("");

  function change(direction: 1 | -1) {
    const current = parseValue(value) ?? 0;
    const next = write(Math.max(0, current + direction * step));
    onChange(next);
    setAnnouncement(stepAnnouncement(label, next));
  }

  const button =
    "flex size-tap-stepper shrink-0 cursor-pointer items-center justify-center rounded-full text-title focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary";

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-label text-text">
        {label}
      </label>
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-label={`Reduser ${noun} med ${stepText}`}
          onClick={() => change(-1)}
          className={`${button} border-2 border-text-muted bg-background text-text`}
        >
          <span aria-hidden="true">−</span>
        </button>
        <input
          id={id}
          name={name}
          inputMode={inputMode ?? (decimals ? "decimal" : "numeric")}
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`h-tap-stepper w-0 min-w-0 flex-1 rounded-md border-2 bg-surface px-2 text-center text-value-input text-text ${
            error ? "border-error" : "border-text-muted"
          } focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
        />
        <button
          type="button"
          aria-label={`Øk ${noun} med ${stepText}`}
          onClick={() => change(1)}
          className={`${button} bg-primary text-on-primary`}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      {/* aria-live without role="status", so the page's own status message stays the only status. */}
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </span>
      {error ? (
        <p id={errorId} className="flex items-start gap-2 text-label text-error">
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
