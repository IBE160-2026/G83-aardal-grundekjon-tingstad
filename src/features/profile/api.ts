// Public surface of the `profile` slice (AD-1). Other code imports this slice only through this file.
// Owns the profile table (AD-3, from Story 1.4) and the theme choice (AD-14, a device cookie).
// Every function that touches user data takes the user id as its first argument and enforces
// its own rules.

export { ANSWER_MESSAGES, answersSchema, parseKm, type ProfileAnswers, toProfile } from "./answers";
export { ProfileEditForm } from "./components/profile-edit-form";
export { ProfileSummary } from "./components/profile-summary";
export { ThemePicker } from "./components/theme-picker";
export { toAnswers } from "./edit";
export { getTheme } from "./get-theme";
export { getProfile, saveProfile } from "./profile";
export {
  EQUIPMENT,
  EXPERIENCES,
  MAIN_FOCUSES,
  MAX_LONGEST_RUN_KM,
  MIN_LONGEST_RUN_KM,
  type ProfileInput,
  profileInputSchema,
  RUNNING_GOALS,
} from "./schemas";
export { type Theme, themeAttribute } from "./theme";
