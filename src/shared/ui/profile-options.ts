// The answer options of the training profile with their bokmål labels, shared by onboarding, the
// Profil summary and «Rediger profil». The values match the profile schema in `features/profile`.

export const FOCUS_OPTIONS = [
  { value: "strength", label: "Styrke" },
  { value: "running", label: "Løping" },
] as const;
export const MAIN_FOCUS_OPTIONS = [
  { value: "upper_body", label: "Overkropp" },
  { value: "lower_body", label: "Underkropp" },
  { value: "full_body", label: "Hele kroppen" },
] as const;
export const EXPERIENCE_OPTIONS = [
  { value: "beginner", label: "Nybegynner" },
  { value: "experienced", label: "Erfaren" },
] as const;
export const GOAL_OPTIONS = [
  { value: "5k", label: "Første 5 km" },
  { value: "10k", label: "10 km" },
  { value: "half_marathon", label: "Halvmaraton" },
] as const;
export const EQUIPMENT_OPTIONS = [
  { value: "gym", label: "På treningssenter" },
  { value: "home", label: "Hjemme" },
] as const;
export const SESSION_COUNTS = [2, 3, 4, 5] as const;

/** The label of an option value, or the value itself when it is unknown. */
export function optionLabel(
  options: readonly { value: string; label: string }[],
  value: string,
): string {
  return options.find((option) => option.value === value)?.label ?? value;
}
