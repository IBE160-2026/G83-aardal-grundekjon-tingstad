import "server-only";

import { and, eq } from "drizzle-orm";

import { getFinishedLogs } from "@/features/logging/api";
import { getDb } from "@/shared/db/client";
import { planVersion, planWeek, program, sessionSlot, versionSession } from "@/shared/db/schema";
import { formatPace } from "@/shared/engine/logs";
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
      fullDistanceKm: versionSession.fullDistanceKm,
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
          // A run reduced by R8 (Story 4.2) keeps its full distance: skipped for R7 and R12.
          reduced: slot.fullDistanceKm !== null,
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
        // A session reduced by R8 (Story 4.2) keeps the full set count: skipped for R6 and R12.
        reduced: exercises.some((e) => e.fullSets !== undefined),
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

/** A run to show the previous pace for: its slot, day and run type. */
export type PaceTarget = { slotId: string; date: CalendarDate; runType: string };

/**
 * The pace of the previous finished run of the same run type before each target's day, as
 * «m:ss» per km (Story 3.5, FR5). A target with no earlier run of its type gets no entry.
 */
export async function runPaces(
  userId: string,
  programId: string,
  targets: readonly PaceTarget[],
  today: CalendarDate,
): Promise<Record<string, string>> {
  if (targets.length === 0) return {};
  const planned = await getDb()
    .select({ slotId: versionSession.sessionSlotId, nameKey: versionSession.nameKey })
    .from(versionSession)
    .innerJoin(planVersion, eq(planVersion.id, versionSession.planVersionId))
    .innerJoin(
      planWeek,
      and(
        eq(planWeek.id, planVersion.planWeekId),
        eq(planWeek.currentVersion, planVersion.version),
      ),
    )
    .where(
      and(
        eq(versionSession.userId, userId),
        eq(planWeek.programId, programId),
        eq(versionSession.kind, "run"),
      ),
    );
  const runType = new Map(planned.map((row) => [row.slotId, row.nameKey]));
  const logs = (await getFinishedLogs(userId, [...runType.keys()], today)).filter(
    (log) => log.distanceKm !== null && log.durationSeconds !== null,
  );
  const paces: Record<string, string> = {};
  for (const target of targets) {
    const earlier = logs.filter(
      (log) =>
        log.slotId !== target.slotId &&
        log.date < target.date &&
        runType.get(log.slotId) === target.runType,
    );
    const latest = earlier.at(-1);
    const pace = latest && formatPace(latest.durationSeconds ?? 0, latest.distanceKm ?? 0);
    if (pace) paces[target.slotId] = pace;
  }
  return paces;
}

/** The previous pace for one run of the user (Løpelogg, Story 3.5), or null. */
export async function previousPace(
  userId: string,
  target: PaceTarget,
  today: CalendarDate,
): Promise<string | null> {
  const [slot] = await getDb()
    .select({ programId: planWeek.programId })
    .from(sessionSlot)
    .innerJoin(planWeek, eq(planWeek.id, sessionSlot.planWeekId))
    .where(and(eq(sessionSlot.id, target.slotId), eq(sessionSlot.userId, userId)))
    .limit(1);
  if (!slot) return null;
  const paces = await runPaces(userId, slot.programId, [target], today);
  return paces[target.slotId] ?? null;
}

/** The previous finished run of the target's type before its day (Story 3.6), or null. */
export async function previousRun(
  userId: string,
  target: PaceTarget,
  today: CalendarDate,
): Promise<{ distanceKm: number; durationSeconds: number } | null> {
  const [slot] = await getDb()
    .select({ programId: planWeek.programId })
    .from(sessionSlot)
    .innerJoin(planWeek, eq(planWeek.id, sessionSlot.planWeekId))
    .where(and(eq(sessionSlot.id, target.slotId), eq(sessionSlot.userId, userId)))
    .limit(1);
  if (!slot) return null;
  const planned = await getDb()
    .select({ slotId: versionSession.sessionSlotId, nameKey: versionSession.nameKey })
    .from(versionSession)
    .innerJoin(planVersion, eq(planVersion.id, versionSession.planVersionId))
    .innerJoin(
      planWeek,
      and(
        eq(planWeek.id, planVersion.planWeekId),
        eq(planWeek.currentVersion, planVersion.version),
      ),
    )
    .where(
      and(
        eq(versionSession.userId, userId),
        eq(planWeek.programId, slot.programId),
        eq(versionSession.kind, "run"),
        eq(versionSession.nameKey, target.runType),
      ),
    );
  const logs = await getFinishedLogs(
    userId,
    planned.map((p) => p.slotId).filter((id) => id !== target.slotId),
    today,
  );
  const earlier = logs.filter(
    (log) => log.date < target.date && log.distanceKm !== null && log.durationSeconds !== null,
  );
  const latest = earlier.at(-1);
  return latest
    ? { distanceKm: latest.distanceKm ?? 0, durationSeconds: latest.durationSeconds ?? 0 }
    : null;
}

/** True when the user's current running program has reached its goal (R14, Story 3.6). */
export async function isRunningGoalReached(userId: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ reachedOn: program.runningGoalReachedOn })
    .from(program)
    .where(and(eq(program.userId, userId), eq(program.isCurrent, true)))
    .limit(1);
  return Boolean(row?.reachedOn);
}
