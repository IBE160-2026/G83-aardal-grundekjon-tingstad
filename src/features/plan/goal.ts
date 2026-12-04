import "server-only";

import { and, eq, isNull } from "drizzle-orm";

import { getProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { planWeek, program, sessionSlot } from "@/shared/db/schema";
import { reachesRunningGoal, runStatus, type SessionStatus } from "@/shared/engine/logs";
import type { CalendarDate } from "@/shared/lib/dates";

import { programLogs } from "./history";

// "Running goal reached" (Story 3.3, R14, AD-7). `logging` calls this when a run is finished, and
// Uke for runs finished at midnight; the engine decides, and the day is stored once on the current
// running program, so a new goal (a new program) starts unset.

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

/**
 * Records the running goal from the program's finished runs, also a run that was saved but finished
 * by the midnight rule (FR7) and so never passed «Fullfør» (team decision 2026-12-04, code review
 * Epic 3). Uke calls this when it reads the week, like the midnight rule itself. The day stored is
 * the run's day. Returns true when the goal was stored now.
 */
export async function recordGoalFromLogs(
  userId: string,
  programId: string,
  today: CalendarDate,
): Promise<boolean> {
  const [current] = await getDb()
    .select({ reachedOn: program.runningGoalReachedOn })
    .from(program)
    .where(
      and(
        eq(program.id, programId),
        eq(program.userId, userId),
        eq(program.isCurrent, true),
        eq(program.focus, "running"),
      ),
    )
    .limit(1);
  if (!current || current.reachedOn) return false;
  const profile = await getProfile(userId);
  if (!profile || profile.focus !== "running") return false;

  const logs = await programLogs(userId, programId, today);
  const reached = logs.find(
    (log) =>
      log.kind === "run" &&
      log.distanceKm !== null &&
      reachesRunningGoal(profile.goal, runStatus(log.distanceKm), log.distanceKm),
  );
  if (!reached) return false;

  const updated = await getDb()
    .update(program)
    .set({ runningGoalReachedOn: reached.date })
    .where(
      and(
        eq(program.id, programId),
        eq(program.userId, userId),
        isNull(program.runningGoalReachedOn),
      ),
    )
    .returning({ id: program.id });
  return updated.length > 0;
}
