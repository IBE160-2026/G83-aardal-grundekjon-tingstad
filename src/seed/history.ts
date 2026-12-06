import "server-only";

import { finishSession, logSets, saveRun } from "@/features/logging/api";
import { ensureCurrentWeek, getCurrentWeek, getSession } from "@/features/plan/api";
import { addDays, type CalendarDate, toOsloDate, weekStart } from "@/shared/lib/dates";
import type { ActionResult } from "@/shared/lib/result";

import type { DemoProfileKey } from "./demo-profiles";

// A logged history for a demo user (Story 3.5 del 2, AD-16): the program starts last Monday, every
// session of last week is logged and finished, and this week's sessions before today too. Uke then
// shows the progressed week (3.4), the counter, «Forrige / Anbefalt» and the pace (3.5). Everything
// goes through the slices' api.ts with the session's day injected as `now`; nothing is written
// directly.

/** The load for a weighted exercise the plan has no load for yet. */
export const DEMO_LOAD_KG = 20;
/** A demo runner's pace in seconds per km. */
export const DEMO_PACE_SECONDS: Partial<Record<DemoProfileKey, number>> = {
  C: 6 * 60 + 30,
  D: 5 * 60 + 30,
};

const at = (date: CalendarDate) => new Date(`${date}T10:00:00Z`);

function ensureOk<T>(result: ActionResult<T>, step: string): T {
  if (!result.ok) throw new Error(`Demo seed failed at ${step}: ${result.code} ${result.message}`);
  return result.data;
}

function duration(km: number, paceSeconds: number): string {
  const seconds = Math.round(km * paceSeconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Logs and finishes one session on its own day, with effort «Passe». */
async function logSession(
  userId: string,
  key: DemoProfileKey,
  session: { slotId: string; date: CalendarDate; kind: string; distanceKm: number | null },
): Promise<void> {
  const now = at(session.date);
  if (session.kind === "run") {
    const km = session.distanceKm ?? 0;
    const pace = DEMO_PACE_SECONDS[key] ?? 6 * 60;
    ensureOk(
      await saveRun(
        userId,
        { slotId: session.slotId, distance: String(km), duration: duration(km, pace) },
        now,
      ),
      "saveRun",
    );
  } else {
    const detail = await getSession(userId, session.slotId);
    if (!detail) throw new Error("Demo seed failed: session not found");
    // Every set of the session in one request: one per set took close to two minutes against
    // the published database.
    const sets = detail.exercises.flatMap((exercise) => {
      const load = exercise.bodyweight ? null : (exercise.load ?? DEMO_LOAD_KG);
      return Array.from({ length: exercise.sets }, (_, i) => ({
        exerciseId: exercise.exerciseId,
        setNumber: i + 1,
        load,
        reps: exercise.reps,
      }));
    });
    if (sets.length > 0) {
      ensureOk(await logSets(userId, { slotId: session.slotId, sets }, now), "logSets");
    }
  }
  ensureOk(await finishSession(userId, { slotId: session.slotId, effort: "ok" }, now), "finish");
}

/** Builds last week's and this week's logged sessions for a new demo user. */
export async function seedDemoHistory(
  userId: string,
  key: DemoProfileKey,
  now: Date,
): Promise<void> {
  const today = toOsloDate(now);
  const lastMonday = addDays(weekStart(today), -7);

  // The program starts last Monday, so week 1 is a full week.
  await ensureCurrentWeek(userId, at(lastMonday));
  const lastWeek = await getCurrentWeek(userId, at(lastMonday));
  for (const session of lastWeek?.sessions ?? []) await logSession(userId, key, session);

  // This week is built from the logs; the sessions before today are done, today's is left.
  const thisWeek = await getCurrentWeek(userId, now);
  for (const session of thisWeek?.sessions ?? []) {
    if (session.date < today) await logSession(userId, key, session);
  }
}
