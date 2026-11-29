import "server-only";

import { getCurrentWeek, getSession, sessionTitle } from "@/features/plan/api";
import { getProfile } from "@/features/profile/api";
import type { CoachPlanSession, CoachRequest } from "@/shared/coach-provider";

// Builds what the Live provider may see (AD-12): the current plan week and the training profile
// fields. Ids, logs, notes, name and email are left out on purpose.

export async function buildCoachContext(
  userId: string,
  now: Date,
): Promise<Omit<CoachRequest, "message"> | null> {
  const profile = await getProfile(userId);
  const week = await getCurrentWeek(userId, now);
  if (!profile || !week) return null;

  const sessions: CoachPlanSession[] = [];
  for (const session of week.sessions) {
    const detail = session.kind === "strength" ? await getSession(userId, session.slotId) : null;
    sessions.push({
      date: session.date,
      kind: session.kind,
      name: sessionTitle(session.nameKey),
      distanceKm: session.distanceKm,
      exercises: (detail?.exercises ?? []).map((exercise) => ({
        name: exercise.name,
        sets: exercise.sets,
        reps: exercise.reps,
        loadKg: exercise.load,
      })),
    });
  }

  return {
    plan: { weekStart: week.weekStart, today: week.today, sessions },
    profile:
      profile.focus === "strength"
        ? {
            focus: "strength",
            goal: profile.mainFocus,
            sessionsPerWeek: profile.sessionsPerWeek,
            equipment: profile.equipment,
            experience: profile.experience,
          }
        : {
            focus: "running",
            goal: profile.goal,
            sessionsPerWeek: profile.sessionsPerWeek,
            equipment: null,
            experience: profile.experience,
          },
  };
}
