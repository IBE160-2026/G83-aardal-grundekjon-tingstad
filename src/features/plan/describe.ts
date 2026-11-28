import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { getDb } from "@/shared/db/client";
import { planVersion, planWeek, sessionSlot, versionSession } from "@/shared/db/schema";
import type { PlannedExercise } from "@/shared/engine/plan";
import type { CalendarDate } from "@/shared/lib/dates";

import { getExercises } from "./library";

// What was planned for some session slots (Story 3.7): day, kind, name key and the exercises with
// their Norwegian names, at each slot's current version. `logging` combines it with its own logs
// for the history (AD-3). Every query filters on the user id.

export type SlotDescription = {
  slotId: string;
  date: CalendarDate;
  kind: "strength" | "run";
  /** The strength template or the run type. */
  nameKey: string;
  exercises: { exerciseId: string; name: string; sets: number; bodyweight: boolean }[];
};

/** The user's own slots among `slotIds`, described; unknown or foreign ids are left out. */
export async function describeSlots(
  userId: string,
  slotIds: readonly string[],
): Promise<SlotDescription[]> {
  if (slotIds.length === 0) return [];
  const rows = await getDb()
    .select({ session: versionSession })
    .from(sessionSlot)
    .innerJoin(planWeek, eq(planWeek.id, sessionSlot.planWeekId))
    .innerJoin(
      planVersion,
      and(
        eq(planVersion.planWeekId, planWeek.id),
        eq(planVersion.version, planWeek.currentVersion),
      ),
    )
    .innerJoin(
      versionSession,
      and(
        eq(versionSession.planVersionId, planVersion.id),
        eq(versionSession.sessionSlotId, sessionSlot.id),
      ),
    )
    .where(and(eq(sessionSlot.userId, userId), inArray(sessionSlot.id, [...slotIds])));
  const library = getExercises();
  return rows.map(({ session }) => ({
    slotId: session.sessionSlotId,
    date: session.date,
    kind: session.kind as SlotDescription["kind"],
    nameKey: session.nameKey,
    exercises: ((session.exercises ?? []) as PlannedExercise[]).map((e) => ({
      exerciseId: e.exerciseId,
      name: library.find((x) => x.id === e.exerciseId)?.nameNo ?? e.exerciseId,
      sets: e.sets,
      bodyweight: e.bodyweight,
    })),
  }));
}
