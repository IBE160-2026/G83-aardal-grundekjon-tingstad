import type { PlanChange } from "../engine/changes";

// The one coach interface (AD-9). `coach` builds a request and asks a provider; only the Live
// provider talks to the language model. A request holds only what AD-12 allows to leave the app:
// the current message, the current plan week and the training profile fields.

/** One planned session of the current week, as the model sees it: no ids, no logs, no notes. */
export type CoachPlanSession = {
  date: string;
  kind: "strength" | "run";
  name: string;
  /** Run distance in km; null for strength. */
  distanceKm: number | null;
  exercises: { name: string; sets: number; reps: number; loadKg: number | null }[];
};

/** The training profile fields (AD-12): never name, email or notes. */
export type CoachTrainingProfile = {
  focus: "strength" | "running";
  /** The running goal, or the strength main focus. */
  goal: string;
  sessionsPerWeek: number;
  /** Where a strength user trains; null for running. */
  equipment: string | null;
  experience: string;
};

export type CoachRequest = {
  message: string;
  plan: { weekStart: string; today: string; sessions: CoachPlanSession[] };
  profile: CoachTrainingProfile;
};

/** Why a reply could not be used. The plan is unchanged in every case (NFR7). */
export type CoachFailure = "refusal" | "timeout" | "invalid" | "api_error";

/** A reply, and the plan changes it proposes as words (AD-10); an empty list proposes nothing. */
export type CoachReply =
  | {
      ok: true;
      reply: string;
      changes: PlanChange[];
      /** Live only: the model saw a medical condition, so the result is dropped (AD-11). */
      medicalCondition?: boolean;
    }
  | { ok: false; reason: CoachFailure };

export interface CoachProvider {
  readonly kind: "live" | "demo";
  reply(request: CoachRequest): Promise<CoachReply>;
}
