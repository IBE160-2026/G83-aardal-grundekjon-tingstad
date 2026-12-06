// The running-goal line of the finished-session popup (Story 3.6, R14). Pure: the page passes
// whether this finish reached the goal (`?mal=1` and the stored goal) and the user's profile.

import { GOAL_DISTANCE_KM, type RunningGoal } from "@/shared/engine/plan-constants";

/** «Du klarte X km! …» when the run reached the running goal, else null. */
export function goalText(
  reached: boolean,
  profile: { focus: "running"; goal: RunningGoal } | { focus: "strength" } | null,
): string | null {
  if (!reached || profile?.focus !== "running") return null;
  const km = String(GOAL_DISTANCE_KM[profile.goal]).replace(".", ",");
  return `Du klarte ${km} km! Vil du sette et nytt mål? Du finner det under Profil.`;
}
