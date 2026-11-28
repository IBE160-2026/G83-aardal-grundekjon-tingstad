import type { ReactNode } from "react";

import { ChoiceCard } from "./choice-card";

// A labelled group of single-choice cards, shared by onboarding (Story 2.4) and «Rediger profil»
// (Story 2.6), so both use the same controls (UX-DR26). A fieldset with a legend, so screen readers
// announce the question with the radio group.

export function FieldGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-label text-text">{legend}</legend>
      {children}
    </fieldset>
  );
}

export function ChoiceList({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: readonly { value: string; label: string }[];
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {options.map((option) => (
        <ChoiceCard
          key={option.value}
          name={name}
          value={option.value}
          checked={value === option.value}
          onChange={() => onChange(option.value)}
        >
          {option.label}
        </ChoiceCard>
      ))}
    </div>
  );
}
