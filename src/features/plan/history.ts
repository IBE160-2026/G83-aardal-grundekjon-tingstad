import "server-only";

import { and, eq } from "drizzle-orm";

import { getFinishedLogs } from "@/features/logging/api";
import { getDb } from "@/shared/db/client";
import { planVersion, planWeek, versionSession } from "@/shared/db/schema";
import type { PlannedExercise } from "@/shared/engine/plan";
import type { RunType } from "@/shared/engine/plan-constants";
import type { SessionLogData } from "@/shared/engine/progression";
import type { CalendarDate } from "@/shared/lib/dates";

// The program's finished logs in the engine's shape (Story 3.4, AD-2, AD-3). `plan` owns what was
// planned for each slot (its current version) and asks `logging` for what was logged; the engine's
// progression then works on plain data.

/** Every finished session of the program, oldest first, with its planned exercises or run type. */
export async function programLogs(
  userId: string,
  programId: string,
  today: CalendarDate,
): Promise<SessionLogData[]> {
  const planned = await getDb()
    .select({
      slotId: versionSession.sessionSlotId,
      kind: versionSession.kind,
      nameKey: versionSession.nameKey,
      exercises: versionSession.exercises,
    })
    .from(versionSession)
    .innerJoin(planVersion, eq(planVersion.id, versionSession.planVersionId))
    .innerJoin(
      planWeek,
      and(
        eq(planWeek.id, planVersion.planWeekId),
        eq(planWeek.currentVersion, planVersion.version),
      ),
    )
    .where(and(eq(versionSession.userId, userId), eq(planWeek.programId, programId)));
  if (planned.length === 0) return [];

  const bySlot = new Map(planned.map((row) => [row.slotId, row]));
  const logs = await getFinishedLogs(userId, [...bySlot.keys()], today);
  return logs.flatMap((log): SessionLogData[] => {
    const slot = bySlot.get(log.slotId);
    if (!slot) return [];
    if (slot.kind === "run") {
      return [
        {
          kind: "run",
          date: log.date,
          runType: slot.nameKey as RunType,
          effort: log.effort,
          // R8 reductions come with Epic 4.
          reduced: false,
          distanceKm: log.distanceKm,
        },
      ];
    }
    const exercises = (slot.exercises ?? []) as PlannedExercise[];
    return [
      {
        kind: "strength",
        date: log.date,
        effort: log.effort,
        reduced: false,
        exercises: exercises.map((e) => ({
          exerciseId: e.exerciseId,
          plannedSets: e.sets,
          sets: log.sets
            .filter((s) => s.exerciseId === e.exerciseId)
            .map((s) => ({ reps: s.reps, loadKg: s.loadKg })),
        })),
      },
    ];
  });
}
