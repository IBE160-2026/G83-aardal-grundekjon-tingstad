import "server-only";

import { and, eq, gte, lte } from "drizzle-orm";

import { getLoggedSlotIds } from "@/features/logging/api";
import { getProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { planDayExclusion } from "@/shared/db/schema";
import { applyChanges, type PlanChange } from "@/shared/engine/changes";
import { addDays, type CalendarDate, toOsloDate } from "@/shared/lib/dates";

import { getExercises } from "./library";
import { readCurrent } from "./replan";
import { changeLines } from "./view";
import { ensureCurrentWeek, toEngineProfile } from "./week";

// What a coach proposal would do to this week (Story 4.2, AD-10, FR10, FR15). The engine applies
// the changes to the current version; this file reads that version, the logged sessions and the
// excluded days, and turns the changed days into the before → after lines. Nothing is written:
// approving arrives in Story 4.3 and computes the same result from the same base.

export type ChangePreview =
  | { ok: true; base: { weekId: string; version: number }; lines: string[] }
  | { ok: false; reason: string };

/** The days of the week starting `monday` that the user has told the coach they cannot train. */
export async function getExcludedDays(
  userId: string,
  monday: CalendarDate,
): Promise<CalendarDate[]> {
  const rows = await getDb()
    .select({ date: planDayExclusion.date })
    .from(planDayExclusion)
    .where(
      and(
        eq(planDayExclusion.userId, userId),
        gte(planDayExclusion.date, monday),
        lte(planDayExclusion.date, addDays(monday, 6)),
      ),
    );
  return rows.map((row) => row.date).sort();
}

/**
 * Applies the changes to the current week in memory and returns the lines and the version they
 * are based on, or the rule the result breaks. Null when the user has no profile or week.
 */
export async function previewChanges(
  userId: string,
  changes: readonly PlanChange[],
  now: Date,
): Promise<ChangePreview | null> {
  if (!(await ensureCurrentWeek(userId, now))) return null;
  const today = toOsloDate(now);
  const [profile, current] = await Promise.all([
    getProfile(userId),
    readCurrent(getDb(), userId, today, false),
  ]);
  if (!profile || !current) return null;

  const logged = new Set(await getLoggedSlotIds(userId, current.slotIds));
  const loggedDates = current.week.sessions
    .filter((_, index) => logged.has(current.slotIds[index]))
    .map((session) => session.date);
  const exercises = getExercises();
  const result = applyChanges(current.week, changes, {
    profile: toEngineProfile(profile),
    exercises,
    today,
    loggedDates,
    excludedDates: await getExcludedDays(userId, current.week.weekStart),
  });
  if (!result.ok) return result;

  const name = (id: string) => exercises.find((e) => e.id === id)?.nameNo ?? id;
  return {
    ok: true,
    base: { weekId: current.weekId, version: current.version },
    lines: result.days.flatMap((day) => changeLines(day, name)),
  };
}
