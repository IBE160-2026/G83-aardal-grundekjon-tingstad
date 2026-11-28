import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/shared/db/client";
import { runLog, sessionLog, setLog } from "@/shared/db/schema";
import { effectiveLogStatus, type LogStatus } from "@/shared/engine/logs";
import type { Effort } from "@/shared/engine/progression";
import type { CalendarDate } from "@/shared/lib/dates";

// The finished logs of some session slots, as plain data (Story 3.4). `plan` asks for the slots of
// its program and combines the logs with the planned content it owns (AD-3), so progression in the
// engine sees what was planned and what was logged.

export type FinishedLog = {
  slotId: string;
  /** The day the session was started: the day it belongs to. */
  date: CalendarDate;
  /** Null when it was finished automatically at midnight (FR7). */
  effort: Effort | null;
  sets: { exerciseId: string; setNumber: number; reps: number; loadKg: number | null }[];
  /** The run's distance, or null when there is no run log. */
  distanceKm: number | null;
  /** The run's time in seconds, or null when there is no run log (Story 3.5: pace). */
  durationSeconds: number | null;
};

/** The finished logs (also by the midnight rule) of the given slots, oldest first. */
export async function getFinishedLogs(
  userId: string,
  slotIds: readonly string[],
  today: CalendarDate,
): Promise<FinishedLog[]> {
  if (slotIds.length === 0) return [];
  const db = getDb();
  const logs = await db
    .select({
      id: sessionLog.id,
      slotId: sessionLog.sessionSlotId,
      status: sessionLog.status,
      startedOn: sessionLog.startedOn,
      effort: sessionLog.effort,
      distanceKm: runLog.distanceKm,
      durationSeconds: runLog.durationSeconds,
    })
    .from(sessionLog)
    .leftJoin(runLog, and(eq(runLog.sessionLogId, sessionLog.id), eq(runLog.userId, userId)))
    .where(and(eq(sessionLog.userId, userId), inArray(sessionLog.sessionSlotId, [...slotIds])))
    .orderBy(asc(sessionLog.startedOn), asc(sessionLog.createdAt));
  const finished = logs.filter(
    (log) =>
      effectiveLogStatus({ status: log.status as LogStatus, startedOn: log.startedOn }, today) ===
      "finished",
  );
  if (finished.length === 0) return [];

  const sets = await db
    .select({
      sessionLogId: setLog.sessionLogId,
      exerciseId: setLog.exerciseId,
      setNumber: setLog.setNumber,
      reps: setLog.reps,
      loadKg: setLog.loadKg,
    })
    .from(setLog)
    .where(
      and(
        eq(setLog.userId, userId),
        inArray(
          setLog.sessionLogId,
          finished.map((log) => log.id),
        ),
      ),
    )
    .orderBy(asc(setLog.setNumber));

  return finished.map((log) => ({
    slotId: log.slotId,
    date: log.startedOn,
    // A session finished by the midnight rule has no effort (FR7).
    effort: log.status === "finished" ? ((log.effort as Effort | null) ?? null) : null,
    sets: sets
      .filter((s) => s.sessionLogId === log.id)
      .map(({ exerciseId, setNumber, reps, loadKg }) => ({ exerciseId, setNumber, reps, loadKg })),
    distanceKm: log.distanceKm,
    durationSeconds: log.durationSeconds,
  }));
}
