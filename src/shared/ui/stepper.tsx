"use client";

import { useId } from "react";

// stepper from DESIGN.md (UX-DR8): − value + on one line. The 56 px buttons keep their size and
// the value field shrinks first, also at 200 % text. The value can be typed (decimal comma or
// point). The buttons are labelled «Øk vekt med 0,5 kilo» / «Reduser reps med 1». An error shows
// under the field and is linked to it with aria-describedby.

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
};

function parse(value: string): number | null {
  const text = value.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

function format(value: number, decimals: boolean): string {
  return decimals ? String(Math.round(value * 10) / 10).replace(".", ",") : String(value);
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
}: StepperProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const stepText = `${format(step, decimals)}${unit ? ` ${unit}` : ""}`;

  function change(direction: 1 | -1) {
    const current = parse(value) ?? 0;
    onChange(format(Math.max(0, current + direction * step), decimals));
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
          inputMode={decimals ? "decimal" : "numeric"}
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
      {error ? (
        <p id={errorId} className="text-label text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
