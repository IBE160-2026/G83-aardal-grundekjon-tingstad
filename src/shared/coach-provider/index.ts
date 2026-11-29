import "server-only";

import { demoProvider } from "./demo";
import { createLiveProvider } from "./live";
import type { CoachProvider } from "./types";

export { DEMO_REPLY } from "./demo";
export type {
  CoachFailure,
  CoachPlanSession,
  CoachProvider,
  CoachReply,
  CoachRequest,
  CoachTrainingProfile,
} from "./types";

/**
 * The provider for a user (AD-9): demo users always get Demo; other users get the provider set
 * by `COACH_MODE` (`live` or `demo`, `demo` when unset or unknown).
 */
export function getCoachProvider({ isDemo }: { isDemo: boolean }): CoachProvider {
  if (isDemo || process.env.COACH_MODE !== "live") return demoProvider;
  return createLiveProvider({ model: process.env.COACH_MODEL_ID });
}
