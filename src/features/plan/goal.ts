import "server-only";

import { and, eq, isNull } from "drizzle-orm";

import { getProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { planWeek, program, sessionSlot } from "@/shared/db/schema";
import { reachesRunningGoal, type SessionStatus } from "@/shared/engine/logs";
import type { CalendarDate } from "@/shared/lib/dates";

// "Running goal reached" (Story 3.3, R14, AD-7). `logging` calls this when a run is finished;
// the engine decides, and the day is stored once on the current running program, so a new goal
// (a new program) starts unset.

/**
 * Records a finished run against the running goal. Returns true when this run reached the goal for
 * the first time on the program. A strength session, a run of an old program or a second goal run
 * changes nothing.
 */
export async function recordFinishedSession(
  userId: string,
  run: { slotId: string; distanceKm: number; status: SessionStatus },
  today: CalendarDate,
): Promise<boolean> {
  const profile = await getProfile(userId);
  if (!profile || profile.focus !== "running") return false;
  if (!reachesRunningGoal(profile.goal, run.status, run.distanceKm)) return false;

  const [owner] = await getDb()
    .select({ programId: program.id })
    .from(sessionSlot)
    .innerJoin(planWeek, eq(planWeek.id, sessionSlot.planWeekId))
    .innerJoin(program, eq(program.id, planWeek.programId))
    .where(
      and(
        eq(sessionSlot.id, run.slotId),
        eq(sessionSlot.userId, userId),
        eq(program.isCurrent, true),
        eq(program.focus, "running"),
      ),
    )
    .limit(1);
  if (!owner) return false;

  const updated = await getDb()
    .update(program)
    .set({ runningGoalReachedOn: today })
    .where(
      and(
        eq(program.id, owner.programId),
        eq(program.userId, userId),
        isNull(program.runningGoalReachedOn),
      ),
    )
    .returning({ id: program.id });
  return updated.length > 0;
}
