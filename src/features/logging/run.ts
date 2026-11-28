import "server-only";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { getSession, type SessionDetail } from "@/features/plan/api";
import { getDb } from "@/shared/db/client";
import { effectiveLogStatus, type LogStatus } from "@/shared/engine/logs";
import { runLog, sessionLog } from "@/shared/db/schema";
import { toOsloDate } from "@/shared/lib/dates";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import { validateRun } from "./validation";

// Logging a run (Story 3.2, FR7, NFR9, NFR11): distance and time, saved by «Fullfør økt». Only
// today's run can be logged (decision 2026-11-28, as for strength). Saving again before the
// session is finished changes the run log; a finished session log rejects every change.

export const RUN_LOG_MESSAGES = {
  notFound: "Fant ikke økta.",
  notToday: "Du kan bare logge dagens økt.",
  finished: "Økta er ferdig og kan ikke endres.",
  invalid: "Sjekk distanse og tid og prøv igjen.",
  saveFailed: "Kunne ikke lagre økta. Prøv igjen.",
} as const;

export type RunSession = {
  session: SessionDetail;
  /** True when the run is today's and not finished: it can be saved. */
  active: boolean;
  status: "not_started" | "in_progress" | "finished";
  /** The saved values, or null when nothing is saved yet. */
  saved: { distanceKm: number; durationSeconds: number } | null;
};

const saveRunSchema = z.strictObject({
  slotId: z.uuid(),
  distance: z.union([z.string().max(20), z.number()]),
  duration: z.string().max(20),
});

/** The user's run with what is saved so far. Null when it is not theirs or not a run. */
export async function getRunSession(
  userId: string,
  slotId: string,
  now: Date,
): Promise<RunSession | null> {
  const session = await getSession(userId, slotId);
  if (!session || session.kind !== "run") return null;
  const [row] = await getDb()
    .select({
      status: sessionLog.status,
      startedOn: sessionLog.startedOn,
      distanceKm: runLog.distanceKm,
      durationSeconds: runLog.durationSeconds,
    })
    .from(sessionLog)
    .leftJoin(runLog, and(eq(runLog.sessionLogId, sessionLog.id), eq(runLog.userId, userId)))
    .where(and(eq(sessionLog.userId, userId), eq(sessionLog.sessionSlotId, slotId)))
    .limit(1);
  // An open log from an earlier day counts as finished (the midnight rule, Story 3.3).
  const status = row
    ? effectiveLogStatus(
        { status: row.status as LogStatus, startedOn: row.startedOn },
        toOsloDate(now),
      )
    : "not_started";
  const saved =
    row && row.distanceKm !== null && row.durationSeconds !== null
      ? { distanceKm: row.distanceKm, durationSeconds: row.durationSeconds }
      : null;
  return {
    session,
    active: session.date === toOsloDate(now) && status !== "finished",
    status,
    saved,
  };
}

/**
 * Saves today's run: starts the session log if needed and stores or changes the run log in one
 * transaction, so sending it twice stores one run log (NFR9).
 */
export async function saveRun(
  userId: string,
  input: unknown,
  now: Date,
): Promise<ActionResult<null>> {
  const parsed = saveRunSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", RUN_LOG_MESSAGES.invalid);
  const { slotId } = parsed.data;
  const today = toOsloDate(now);

  const session = await getSession(userId, slotId);
  if (!session || session.kind !== "run") return fail("not_found", RUN_LOG_MESSAGES.notFound);
  if (session.date !== today) return fail("not_today", RUN_LOG_MESSAGES.notToday);
  const valid = validateRun(parsed.data);
  if (!valid.ok) {
    const message = valid.errors.distance ?? valid.errors.duration ?? RUN_LOG_MESSAGES.invalid;
    return fail("invalid_input", message, {
      ...(valid.errors.distance ? { distance: valid.errors.distance } : {}),
      ...(valid.errors.duration ? { duration: valid.errors.duration } : {}),
    });
  }

  return getDb().transaction(async (tx) => {
    await tx
      .insert(sessionLog)
      .values({ userId, sessionSlotId: slotId, startedOn: today })
      .onConflictDoNothing();
    // Locking the log makes two requests for the same run take turns.
    const [log] = await tx
      .select()
      .from(sessionLog)
      .where(and(eq(sessionLog.userId, userId), eq(sessionLog.sessionSlotId, slotId)))
      .limit(1)
      .for("update");
    if (!log) return fail<null>("not_found", RUN_LOG_MESSAGES.notFound);
    if (
      effectiveLogStatus({ status: log.status as LogStatus, startedOn: log.startedOn }, today) ===
      "finished"
    ) {
      return fail<null>("finished", RUN_LOG_MESSAGES.finished);
    }
    await tx
      .insert(runLog)
      .values({ userId, sessionLogId: log.id, ...valid.values })
      .onConflictDoUpdate({ target: runLog.sessionLogId, set: valid.values });
    return ok(null);
  });
}
