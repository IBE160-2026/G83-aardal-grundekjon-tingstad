import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  FOCUS_OPTIONS,
  GOAL_OPTIONS,
  MAIN_FOCUS_OPTIONS,
  optionLabel,
} from "@/shared/ui/profile-options";

import type { ProfileInput } from "../schemas";

// The profile summary on Profil (Story 2.6, mockups/key-profil.html): one row per answer.

function rows(profile: ProfileInput): [string, string][] {
  const focus: [string, string] = ["Fokus", optionLabel(FOCUS_OPTIONS, profile.focus)];
  const sessions: [string, string] = ["Økter i uka", String(profile.sessionsPerWeek)];
  if (profile.focus === "strength") {
    return [
      focus,
      ["Hovedfokus", optionLabel(MAIN_FOCUS_OPTIONS, profile.mainFocus)],
      ["Erfaring", optionLabel(EXPERIENCE_OPTIONS, profile.experience)],
      sessions,
      ["Hvor trener du?", optionLabel(EQUIPMENT_OPTIONS, profile.equipment)],
    ];
  }
  return [
    focus,
    ["Løpemål", optionLabel(GOAL_OPTIONS, profile.goal)],
    ["Lengste løpetur", `${String(profile.longestRunKm).replace(".", ",")} km`],
    sessions,
  ];
}

export function ProfileSummary({ profile }: { profile: ProfileInput }) {
  return (
    <dl className="flex flex-col rounded-md border border-border bg-surface px-4">
      {rows(profile).map(([label, value], index) => (
        <div
          key={label}
          className={`flex min-h-tap-min flex-wrap items-center justify-between gap-x-4 py-2 ${index > 0 ? "border-t border-border" : ""}`}
        >
          <dt className="text-meta text-text-muted">{label}</dt>
          <dd className="text-body text-text [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
