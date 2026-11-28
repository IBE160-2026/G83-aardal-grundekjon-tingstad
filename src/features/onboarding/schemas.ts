import { ANSWER_MESSAGES } from "@/features/profile/api";

// The onboarding answers are the profile answers (Story 2.4). Their validation lives in the
// profile slice, so «Rediger profil» (Story 2.6) uses exactly the same rules.

export {
  answersSchema,
  parseKm,
  type ProfileAnswers as OnboardingAnswers,
  toProfile,
} from "@/features/profile/api";

export const MESSAGES = {
  ...ANSWER_MESSAGES,
  unexpected: "Vi fikk ikke laget planen. Prøv igjen om litt.",
} as const;
