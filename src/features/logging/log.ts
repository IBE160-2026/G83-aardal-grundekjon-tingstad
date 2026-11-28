import "server-only";

import { and, asc, desc, eq, gt, inArray, ne } from "drizzle-orm";
import { z } from "zod";

import { getSession, type SessionDetail } from "@/features/plan/api";
import { getDb } from "@/shared/db/client";
import { effectiveLogStatus, type LogStatus } from "@/shared/engine/logs";
import { sessionLog, setLog } from "@/shared/db/schema";
import { type CalendarDate, toOsloDate } from "@/shared/lib/dates";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import {
  exerciseProgress,
  type ExerciseProgress,
  type LoggedSet,
  nextExerciseId,
} from "./progress";
import { validateSet } from "./validation";

// Logging a strength session set by set (Story 3.1, FR7, AD-8, NFR9, NFR11). Only today's
// session can be logged (decision 2026-11-28). Each set is saved at once, so the session is
// restored from the database. A finished session log rejects every change.

export const LOG_MESSAGES = {
  notFound: "Fant ikke økta.",
  notToday: "Du kan bare logge dagens økt.",
  finished: "Økta er ferdig og kan ikke endres.",
  invalidSet: "Settet finnes ikke.",
  saveFailed: "Kunne ikke lagre settet. Prøv igjen.",
} as const;

export type LoggingSession = {
  session: SessionDetail;
  /** True when the session is today's and not finished: sets can be logged. */
  active: boolean;
  status: "not_started" | "in_progress" | "finished";
  exercises: ExerciseProgress[];
  /** Exercises the user has never logged before this session: the card shows the one-time hint. */
  firstTime: string[];
  /**
   * What the user did last time per exercise logged before (Story 3.5): the load of the last set
   * with a load in the latest earlier session, or the reps of its last set for bodyweight.
   */
  previous: Record<string, { loadKg: number | null; reps: number }>;
};

const refSchema = z.strictObject({
  slotId: z.uuid(),
  exerciseId: z.string().min(1).max(100),
  setNumber: z.int().min(1).max(20),
});
const logSetSchema = refSchema.extend({
  load: z.union([z.string().max(20), z.number(), z.null()]),
  reps: z.union([z.string().max(20), z.number()]),
});

export type LogSetResult = {
  setNumber: number;
  /** The exercise to open next, or null for the overview; undefined while sets are left. */
  next?: string | null;
};

async function readLog(userId: string, slotId: string) {
  const [log] = await getDb()
    .select()
    .from(sessionLog)
    .where(and(eq(sessionLog.userId, userId), eq(sessionLog.sessionSlotId, slotId)))
    .limit(1);
  return log ?? null;
}

async function readSets(userId: string, logId: string): Promise<LoggedSet[]> {
  return getDb()
    .select({
      exerciseId: setLog.exerciseId,
      setNumber: setLog.setNumber,
      loadKg: setLog.loadKg,
      reps: setLog.reps,
    })
    .from(setLog)
    .where(and(eq(setLog.userId, userId), eq(setLog.sessionLogId, logId)))
    .orderBy(asc(setLog.setNumber));
}

/** The exercises of the session the user has logged in another session before. */
async function loggedBefore(
  userId: string,
  exerciseIds: string[],
  logId: string | null,
): Promise<Set<string>> {
  if (exerciseIds.length === 0) return new Set();
  const rows = await getDb()
    .selectDistinct({ exerciseId: setLog.exerciseId })
    .from(setLog)
    .where(
      and(
        eq(setLog.userId, userId),
        inArray(setLog.exerciseId, exerciseIds),
        logId ? ne(setLog.sessionLogId, logId) : undefined,
      ),
    );
  return new Set(rows.map((r) => r.exerciseId));
}

/**
 * The last load (or reps) per exercise from the latest earlier session the user logged it in,
 * never this session (Story 3.5, FR5).
 */
async function previousSets(
  userId: string,
  exerciseIds: string[],
  logId: string | null,
): Promise<LoggingSession["previous"]> {
  if (exerciseIds.length === 0) return {};
  const rows = await getDb()
    .select({
      logId: setLog.sessionLogId,
      exerciseId: setLog.exerciseId,
      setNumber: setLog.setNumber,
      loadKg: setLog.loadKg,
      reps: setLog.reps,
    })
    .from(setLog)
    .innerJoin(sessionLog, eq(sessionLog.id, setLog.sessionLogId))
    .where(
      and(
        eq(setLog.userId, userId),
        eq(sessionLog.userId, userId),
        inArray(setLog.exerciseId, exerciseIds),
        logId ? ne(setLog.sessionLogId, logId) : undefined,
      ),
    )
    .orderBy(desc(sessionLog.startedOn), desc(sessionLog.createdAt), desc(setLog.setNumber));
  const previous: LoggingSession["previous"] = {};
  for (const exerciseId of exerciseIds) {
    const latestLog = rows.find((r) => r.exerciseId === exerciseId)?.logId;
    if (!latestLog) continue;
    // Rows are newest first and highest set first: the first one with a load is the last set
    // with a load; for bodyweight the first one is the last set.
    const sets = rows.filter((r) => r.exerciseId === exerciseId && r.logId === latestLog);
    const withLoad = sets.find((r) => r.loadKg !== null);
    const last = withLoad ?? sets[0];
    previous[exerciseId] = { loadKg: last.loadKg, reps: last.reps };
  }
  return previous;
}

/** The user's strength session with what is logged so far. Null when it is not theirs. */
export async function getLoggingSession(
  userId: string,
  slotId: string,
  now: Date,
): Promise<LoggingSession | null> {
  const session = await getSession(userId, slotId);
  if (!session || session.kind !== "strength") return null;
  const log = await readLog(userId, slotId);
  const sets = log ? await readSets(userId, log.id) : [];
  const ids = session.exercises.map((e) => e.exerciseId);
  const before = await loggedBefore(userId, ids, log?.id ?? null);
  const previous = await previousSets(userId, ids, log?.id ?? null);
  // An open log from an earlier day counts as finished (the midnight rule, Story 3.3).
  const status = log
    ? effectiveLogStatus(
        { status: log.status as LogStatus, startedOn: log.startedOn },
        toOsloDate(now),
      )
    : "not_started";
  return {
    session,
    active: session.date === toOsloDate(now) && status !== "finished",
    status,
    exercises: session.exercises.map((e) => exerciseProgress(e, sets)),
    firstTime: ids.filter((id) => !before.has(id)),
    previous,
  };
}

/** The slot of today's session the user has started but not finished, if any (Uke). */
export async function getActiveSlotId(userId: string, now: Date): Promise<string | null> {
  const [row] = await getDb()
    .select({ slotId: sessionLog.sessionSlotId })
    .from(sessionLog)
    .where(
      and(
        eq(sessionLog.userId, userId),
        eq(sessionLog.status, "in_progress"),
        eq(sessionLog.startedOn, toOsloDate(now)),
      ),
    )
    .limit(1);
  return row?.slotId ?? null;
}

type Checked = { session: SessionDetail; exercise: SessionDetail["exercises"][number] };

async function checkTarget(
  userId: string,
  slotId: string,
  exerciseId: string,
  today: CalendarDate,
): Promise<ActionResult<Checked>> {
  const session = await getSession(userId, slotId);
  if (!session || session.kind !== "strength") return fail("not_found", LOG_MESSAGES.notFound);
  if (session.date !== today) return fail("not_today", LOG_MESSAGES.notToday);
  const exercise = session.exercises.find((e) => e.exerciseId === exerciseId);
  if (!exercise) return fail("not_found", LOG_MESSAGES.notFound);
  return ok({ session, exercise });
}

/**
 * Logs one set (or changes a logged one: same exercise and set number). The first set starts the
 * session log. Sending the same request twice stores one row (NFR9).
 */
export async function logSet(
  userId: string,
  input: unknown,
  now: Date,
): Promise<ActionResult<LogSetResult>> {
  const parsed = logSetSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", LOG_MESSAGES.invalidSet);
  const { slotId, exerciseId, setNumber } = parsed.data;
  const today = toOsloDate(now);

  const target = await checkTarget(userId, slotId, exerciseId, today);
  if (!target.ok) return target;
  const { exercise } = target.data;
  if (setNumber > exercise.sets) return fail("invalid_input", LOG_MESSAGES.invalidSet);
  const valid = validateSet(parsed.data, exercise.bodyweight);
  if (!valid.ok) {
    const message = valid.errors.load ?? valid.errors.reps ?? LOG_MESSAGES.invalidSet;
    return fail("invalid_input", message, {
      ...(valid.errors.load ? { load: valid.errors.load } : {}),
      ...(valid.errors.reps ? { reps: valid.errors.reps } : {}),
    });
  }

  const result = await getDb().transaction(async (tx) => {
    await tx
      .insert(sessionLog)
      .values({ userId, sessionSlotId: slotId, startedOn: today })
      .onConflictDoNothing();
    // Locking the log makes two requests for the same session take turns.
    const [log] = await tx
      .select()
      .from(sessionLog)
      .where(and(eq(sessionLog.userId, userId), eq(sessionLog.sessionSlotId, slotId)))
      .limit(1)
      .for("update");
    if (!log) return fail<null>("not_found", LOG_MESSAGES.notFound);
    if (
      effectiveLogStatus({ status: log.status as LogStatus, startedOn: log.startedOn }, today) ===
      "finished"
    ) {
      return fail<null>("finished", LOG_MESSAGES.finished);
    }

    const existing = await tx
      .select({ setNumber: setLog.setNumber })
      .from(setLog)
      .where(
        and(
          eq(setLog.userId, userId),
          eq(setLog.sessionLogId, log.id),
          eq(setLog.exerciseId, exerciseId),
        ),
      );
    // A set is either an existing one (an edit) or the next one: no gaps.
    if (setNumber > existing.length + 1)
      return fail<null>("invalid_input", LOG_MESSAGES.invalidSet);

    await tx
      .insert(setLog)
      .values({
        userId,
        sessionLogId: log.id,
        exerciseId,
        setNumber,
        loadKg: valid.values.loadKg,
        reps: valid.values.reps,
      })
      .onConflictDoUpdate({
        target: [setLog.sessionLogId, setLog.exerciseId, setLog.setNumber],
        set: { loadKg: valid.values.loadKg, reps: valid.values.reps },
      });
    return ok(null);
  });
  if (!result.ok) return result;

  const fresh = await getLoggingSession(userId, slotId, now);
  const progress = fresh?.exercises ?? [];
  const current = progress.find((p) => p.exerciseId === exerciseId);
  if (!current || current.status !== "done") return ok({ setNumber });
  return ok({ setNumber, next: nextExerciseId(progress, exerciseId) });
}

/** Removes a logged set; the later sets of the exercise move down one number. */
export async function removeSet(
  userId: string,
  input: unknown,
  now: Date,
): Promise<ActionResult<null>> {
  const parsed = refSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", LOG_MESSAGES.invalidSet);
  const { slotId, exerciseId, setNumber } = parsed.data;
  const today = toOsloDate(now);
  const target = await checkTarget(userId, slotId, exerciseId, today);
  if (!target.ok) return target;

  return getDb().transaction(async (tx) => {
    const [log] = await tx
      .select()
      .from(sessionLog)
      .where(and(eq(sessionLog.userId, userId), eq(sessionLog.sessionSlotId, slotId)))
      .limit(1)
      .for("update");
    if (!log) return fail<null>("invalid_input", LOG_MESSAGES.invalidSet);
    if (
      effectiveLogStatus({ status: log.status as LogStatus, startedOn: log.startedOn }, today) ===
      "finished"
    ) {
      return fail<null>("finished", LOG_MESSAGES.finished);
    }
    const mine = and(
      eq(setLog.userId, userId),
      eq(setLog.sessionLogId, log.id),
      eq(setLog.exerciseId, exerciseId),
    );
    const removed = await tx
      .delete(setLog)
      .where(and(mine, eq(setLog.setNumber, setNumber)))
      .returning({ id: setLog.id });
    // Already removed (a repeated request): nothing more to do.
    if (removed.length === 0) return ok(null);
    // Two steps, so the unique key never sees two sets with the same number mid-update.
    const later = await tx
      .select({ id: setLog.id, setNumber: setLog.setNumber })
      .from(setLog)
      .where(and(mine, gt(setLog.setNumber, setNumber)));
    for (const row of later) {
      await tx.update(setLog).set({ setNumber: -row.setNumber }).where(eq(setLog.id, row.id));
    }
    for (const row of later) {
      await tx
        .update(setLog)
        .set({ setNumber: row.setNumber - 1 })
        .where(eq(setLog.id, row.id));
    }
    return ok(null);
  });
}
