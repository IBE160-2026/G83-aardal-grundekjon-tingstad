import "server-only";

import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { getSession, recordFinishedSession, type SessionDetail } from "@/features/plan/api";
import { getDb } from "@/shared/db/client";
import { runLog, sessionLog, setLog } from "@/shared/db/schema";
import {
  effectiveLogStatus,
  type LogStatus,
  runStatus,
  type SessionStatus,
  strengthStatus,
} from "@/shared/engine/logs";
import { type CalendarDate, toOsloDate } from "@/shared/lib/dates";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

// Finishing a session (Story 3.3, FR7, AD-2, AD-8, NFR9): the user picks an effort once and may
// add a note, and the session log is locked. The status (completed, partly, not completed) is
// derived by the engine from the logs. A finished run is recorded against the running goal (R14).

export const FINISH_MESSAGES = {
  notFound: "Fant ikke økta.",
  notToday: "Du kan bare fullføre dagens økt.",
  effortRequired: "Velg hvor anstrengende økta var.",
  noteTooLong: "Notatet kan være høyst 500 tegn.",
  runMissing: "Lagre distanse og tid før du fullfører.",
  saveFailed: "Kunne ikke lagre økta. Prøv igjen.",
} as const;

export const MAX_NOTE_LENGTH = 500;

const finishSchema = z.strictObject({
  slotId: z.uuid(),
  effort: z.enum(["easy", "ok", "hard"], { error: FINISH_MESSAGES.effortRequired }),
  note: z.string().max(MAX_NOTE_LENGTH, { error: FINISH_MESSAGES.noteTooLong }).optional(),
});

export type FinishContext = {
  session: SessionDetail;
  /** True when today's session is not finished yet: the effort screen can be used. */
  open: boolean;
  /**
   * True when the user finished the session with «Fullfør»: the popup may open (Story 3.6). A
   * session finished by the midnight rule never gets the popup (FR7), and one not finished neither.
   */
  finished: boolean;
  /** A run needs its distance and time saved before it can be finished. */
  needsRun: boolean;
};

/** What the effort screen needs for the user's session. Null when it is not theirs. */
export async function getFinishContext(
  userId: string,
  slotId: string,
  now: Date,
): Promise<FinishContext | null> {
  const session = await getSession(userId, slotId);
  if (!session) return null;
  const today = toOsloDate(now);
  const [row] = await getDb()
    .select({ status: sessionLog.status, startedOn: sessionLog.startedOn, runId: runLog.id })
    .from(sessionLog)
    .leftJoin(runLog, and(eq(runLog.sessionLogId, sessionLog.id), eq(runLog.userId, userId)))
    .where(and(eq(sessionLog.userId, userId), eq(sessionLog.sessionSlotId, slotId)))
    .limit(1);
  const finished =
    row &&
    effectiveLogStatus({ status: row.status as LogStatus, startedOn: row.startedOn }, today) ===
      "finished";
  return {
    session,
    open: session.date === today && !finished,
    finished: row?.status === "finished",
    needsRun: session.kind === "run" && !row?.runId,
  };
}

/**
 * Finishes today's session with an effort and an optional note, and locks it. A session that is
 * already finished (also by the midnight rule) is left as it is and the call succeeds, so pressing
 * «Fullfør» twice finishes it once (NFR9).
 */
export async function finishSession(
  userId: string,
  input: unknown,
  now: Date,
): Promise<ActionResult<{ status: SessionStatus; goalReached: boolean }>> {
  const parsed = finishSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0];
    if (field === "effort") {
      return fail("invalid_input", FINISH_MESSAGES.effortRequired, {
        effort: FINISH_MESSAGES.effortRequired,
      });
    }
    if (field === "note") {
      return fail("invalid_input", FINISH_MESSAGES.noteTooLong, {
        note: FINISH_MESSAGES.noteTooLong,
      });
    }
    return fail("invalid_input", FINISH_MESSAGES.notFound);
  }
  const { slotId, effort } = parsed.data;
  const note = parsed.data.note?.trim() ? parsed.data.note.trim() : null;
  const today = toOsloDate(now);

  const session = await getSession(userId, slotId);
  if (!session) return fail("not_found", FINISH_MESSAGES.notFound);
  if (session.date !== today) return fail("not_today", FINISH_MESSAGES.notToday);

  const result = await getDb().transaction(async (tx) => {
    // A strength session may be finished with nothing logged (not completed); a run may not.
    if (session.kind === "strength") {
      await tx
        .insert(sessionLog)
        .values({ userId, sessionSlotId: slotId, startedOn: today })
        .onConflictDoNothing();
    }
    const [log] = await tx
      .select()
      .from(sessionLog)
      .where(and(eq(sessionLog.userId, userId), eq(sessionLog.sessionSlotId, slotId)))
      .limit(1)
      .for("update");
    if (!log)
      return fail<{ status: SessionStatus; distanceKm: number | null; first: boolean }>(
        "run_missing",
        FINISH_MESSAGES.runMissing,
      );

    const [run] = await tx
      .select({ distanceKm: runLog.distanceKm })
      .from(runLog)
      .where(and(eq(runLog.userId, userId), eq(runLog.sessionLogId, log.id)))
      .limit(1);
    if (session.kind === "run" && !run) {
      return fail<{ status: SessionStatus; distanceKm: number | null; first: boolean }>(
        "run_missing",
        FINISH_MESSAGES.runMissing,
      );
    }
    const sets = await tx
      .select({ exerciseId: setLog.exerciseId, setNumber: setLog.setNumber, reps: setLog.reps })
      .from(setLog)
      .where(and(eq(setLog.userId, userId), eq(setLog.sessionLogId, log.id)));
    const status =
      session.kind === "run"
        ? runStatus(run?.distanceKm ?? null)
        : strengthStatus(session.exercises, sets);

    const alreadyFinished =
      effectiveLogStatus({ status: log.status as LogStatus, startedOn: log.startedOn }, today) ===
      "finished";
    if (!alreadyFinished) {
      await tx
        .update(sessionLog)
        .set({ status: "finished", effort, note })
        .where(and(eq(sessionLog.id, log.id), eq(sessionLog.userId, userId)));
    }
    return ok({ status, distanceKm: run?.distanceKm ?? null, first: !alreadyFinished });
  });
  if (!result.ok) return result;

  // R14: only the call that finished the run records it, so a repeated press does nothing more.
  let goalReached = false;
  if (session.kind === "run" && result.data.first && result.data.distanceKm !== null) {
    goalReached = await recordFinishedSession(
      userId,
      { slotId, distanceKm: result.data.distanceKm, status: result.data.status },
      today,
    );
  }
  // Story 3.6: the popup celebrates the goal once, on the run that reached it.
  return ok({ status: result.data.status, goalReached });
}

/** The slots of the week whose session is finished, also by the midnight rule (Uke, Story 3.3). */
export async function getFinishedSlotIds(
  userId: string,
  slotIds: readonly string[],
  today: CalendarDate,
): Promise<string[]> {
  if (slotIds.length === 0) return [];
  const rows = await getDb()
    .select({
      slotId: sessionLog.sessionSlotId,
      status: sessionLog.status,
      startedOn: sessionLog.startedOn,
    })
    .from(sessionLog)
    .where(and(eq(sessionLog.userId, userId), inArray(sessionLog.sessionSlotId, [...slotIds])));
  return rows
    .filter(
      (row) =>
        effectiveLogStatus({ status: row.status as LogStatus, startedOn: row.startedOn }, today) ===
        "finished",
    )
    .map((row) => row.slotId);
}

/**
 * The slots that have a log at all, in progress or finished (Story 4.2): a coach change never
 * touches them (AD-8).
 */
export async function getLoggedSlotIds(
  userId: string,
  slotIds: readonly string[],
): Promise<string[]> {
  if (slotIds.length === 0) return [];
  const rows = await getDb()
    .select({ slotId: sessionLog.sessionSlotId })
    .from(sessionLog)
    .where(and(eq(sessionLog.userId, userId), inArray(sessionLog.sessionSlotId, [...slotIds])));
  return rows.map((row) => row.slotId);
}
