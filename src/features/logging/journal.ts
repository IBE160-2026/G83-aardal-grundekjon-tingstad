import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { describeSlots, type SlotDescription } from "@/features/plan/api";
import { getDb } from "@/shared/db/client";
import { runLog, sessionLog, setLog } from "@/shared/db/schema";
import {
  effectiveLogStatus,
  type LogStatus,
  runStatus,
  type SessionStatus,
  strengthStatus,
} from "@/shared/engine/logs";
import type { Effort } from "@/shared/engine/progression";
import type { CalendarDate } from "@/shared/lib/dates";

// The training history (Story 3.7, FR8, NFR2): the user's finished sessions from every program,
// newest first, and the read-only detail of one. «Finished» is the engine's effective status, so a
// session left open past midnight is listed too. Only the user's own logs are ever read.

export type HistoryEntry = {
  slotId: string;
  date: CalendarDate;
  kind: SlotDescription["kind"];
  nameKey: string;
  status: SessionStatus;
  /** Null when the session was finished automatically at midnight (FR7). */
  effort: Effort | null;
};

export type HistoryDetail = HistoryEntry & {
  note: string | null;
  exercises: {
    exerciseId: string;
    name: string;
    bodyweight: boolean;
    sets: { setNumber: number; loadKg: number | null; reps: number }[];
  }[];
  run: { distanceKm: number; durationSeconds: number } | null;
};

type LogRow = {
  id: string;
  slotId: string;
  status: string;
  startedOn: CalendarDate;
  effort: string | null;
  note: string | null;
  distanceKm: number | null;
  durationSeconds: number | null;
};

async function finishedLogs(
  userId: string,
  today: CalendarDate,
  slotId?: string,
): Promise<LogRow[]> {
  const rows = await getDb()
    .select({
      id: sessionLog.id,
      slotId: sessionLog.sessionSlotId,
      status: sessionLog.status,
      startedOn: sessionLog.startedOn,
      effort: sessionLog.effort,
      note: sessionLog.note,
      distanceKm: runLog.distanceKm,
      durationSeconds: runLog.durationSeconds,
    })
    .from(sessionLog)
    .leftJoin(runLog, and(eq(runLog.sessionLogId, sessionLog.id), eq(runLog.userId, userId)))
    .where(
      and(eq(sessionLog.userId, userId), slotId ? eq(sessionLog.sessionSlotId, slotId) : undefined),
    )
    .orderBy(desc(sessionLog.startedOn), desc(sessionLog.createdAt));
  return rows.filter(
    (row) =>
      effectiveLogStatus({ status: row.status as LogStatus, startedOn: row.startedOn }, today) ===
      "finished",
  );
}

async function setsOf(userId: string, logIds: string[]) {
  if (logIds.length === 0) return [];
  return getDb()
    .select({
      logId: setLog.sessionLogId,
      exerciseId: setLog.exerciseId,
      setNumber: setLog.setNumber,
      loadKg: setLog.loadKg,
      reps: setLog.reps,
    })
    .from(setLog)
    .where(and(eq(setLog.userId, userId), inArray(setLog.sessionLogId, logIds)))
    .orderBy(asc(setLog.setNumber));
}

function entry(
  log: LogRow,
  slot: SlotDescription,
  sets: { exerciseId: string; setNumber: number; reps: number }[],
): HistoryEntry {
  const status =
    slot.kind === "run"
      ? runStatus(log.distanceKm)
      : strengthStatus(
          slot.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets })),
          sets,
        );
  return {
    slotId: log.slotId,
    date: log.startedOn,
    kind: slot.kind,
    nameKey: slot.nameKey,
    status,
    // A session finished by the midnight rule has no effort.
    effort: log.status === "finished" ? ((log.effort as Effort | null) ?? null) : null,
  };
}

/** The user's finished sessions, newest first (Historikk). */
export async function getHistory(userId: string, today: CalendarDate): Promise<HistoryEntry[]> {
  const logs = await finishedLogs(userId, today);
  if (logs.length === 0) return [];
  const [slots, sets] = await Promise.all([
    describeSlots(
      userId,
      logs.map((l) => l.slotId),
    ),
    setsOf(
      userId,
      logs.map((l) => l.id),
    ),
  ]);
  const bySlot = new Map(slots.map((s) => [s.slotId, s]));
  return logs.flatMap((log) => {
    const slot = bySlot.get(log.slotId);
    return slot
      ? [
          entry(
            log,
            slot,
            sets.filter((s) => s.logId === log.id),
          ),
        ]
      : [];
  });
}

/** One finished session of the user, read-only (Øktdetalj); null when not theirs or not finished. */
export async function getHistoryDetail(
  userId: string,
  slotId: string,
  today: CalendarDate,
): Promise<HistoryDetail | null> {
  // A path that is not a UUID can never match; Postgres would reject it with an error.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slotId)) return null;
  const [log] = await finishedLogs(userId, today, slotId);
  if (!log) return null;
  const [[slot], sets] = await Promise.all([
    describeSlots(userId, [slotId]),
    setsOf(userId, [log.id]),
  ]);
  if (!slot) return null;
  return {
    ...entry(log, slot, sets),
    note: log.note,
    exercises: slot.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      name: e.name,
      bodyweight: e.bodyweight,
      sets: sets
        .filter((s) => s.exerciseId === e.exerciseId)
        .map(({ setNumber, loadKg, reps }) => ({ setNumber, loadKg, reps })),
    })),
    run:
      log.distanceKm !== null && log.durationSeconds !== null
        ? { distanceKm: log.distanceKm, durationSeconds: log.durationSeconds }
        : null,
  };
}
