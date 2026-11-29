import "server-only";

import { and, eq, gte, lte } from "drizzle-orm";

import { getLoggedSlotIds } from "@/features/logging/api";
import { getProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { planDayExclusion, planVersion, planWeek } from "@/shared/db/schema";
import { applyChanges as applyToWeek, type PlanChange } from "@/shared/engine/changes";
import { addDays, type CalendarDate, toOsloDate } from "@/shared/lib/dates";

import { getExercises } from "./library";
import { type CurrentPlan, readCurrent } from "./replan";
import { changeLines } from "./view";
import { ensureCurrentWeek, storeSessions, toEngineProfile, type Tx } from "./week";

// What a coach proposal would do to this week (Story 4.2, AD-10, FR10, FR15). The engine applies
// the changes to the current version; this file reads that version, the logged sessions and the
// excluded days, and turns the changed days into the before → after lines. Approving (Story 4.3)
// computes the same result from the same base and stores it as the next version.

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

  const result = await compute(userId, current, profile, changes, today);
  if (!result.ok) return result;

  return {
    ok: true,
    base: { weekId: current.weekId, version: current.version },
    lines: linesOf(result.days),
  };
}

/** The before → after lines for the changed days, as the proposal card shows them. */
function linesOf(days: Parameters<typeof changeLines>[0][]): string[] {
  const exercises = getExercises();
  const name = (id: string) => exercises.find((e) => e.id === id)?.nameNo ?? id;
  return days.flatMap((day) => changeLines(day, name));
}

type Profile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

/** The engine's result for the changes on the given version, with logged and excluded days. */
async function compute(
  userId: string,
  current: CurrentPlan,
  profile: Profile,
  changes: readonly PlanChange[],
  today: CalendarDate,
) {
  const logged = new Set(await getLoggedSlotIds(userId, current.slotIds));
  const loggedDates = current.week.sessions
    .filter((_, index) => logged.has(current.slotIds[index]))
    .map((session) => session.date);
  return applyToWeek(current.week, changes, {
    profile: toEngineProfile(profile),
    exercises: getExercises(),
    today,
    loggedDates,
    excludedDates: await getExcludedDays(userId, current.week.weekStart),
  });
}

export type ApplyResult =
  { status: "applied"; version: number; todaySlotId: string | null } | { status: "stale" };

/**
 * Stores an approved proposal as the next version of the current week, inside the caller's
 * transaction (Story 4.3, AD-7, AD-10). The week is locked; if its id or version is not the
 * proposal's base, the engine now finds a rule break (a day has passed, a session was logged), or
 * the result is no longer what the card showed (`lines`, e.g. «today's session» is another day
 * now), nothing is written and the result is `stale` (NFR9). Each session keeps its slot (AD-8); a
 * dropped session gets no row in the new version. Excluded days are stored for later changes.
 */
export async function applyChanges(
  tx: Tx,
  userId: string,
  input: {
    changes: readonly PlanChange[];
    base: { weekId: string; version: number };
    /** The lines the user saw on the card; approval applies only that result. */
    lines: readonly string[];
    now: Date;
  },
): Promise<ApplyResult> {
  const today = toOsloDate(input.now);
  const current = await readCurrent(tx, userId, today, true);
  if (!current || current.weekId !== input.base.weekId || current.version !== input.base.version) {
    return { status: "stale" };
  }
  const profile = await getProfile(userId);
  if (!profile) return { status: "stale" };
  const result = await compute(userId, current, profile, input.changes, today);
  if (!result.ok) return { status: "stale" };
  const lines = linesOf(result.days);
  if (lines.length !== input.lines.length || lines.some((line, i) => line !== input.lines[i])) {
    return { status: "stale" };
  }

  const version = current.version + 1;
  const [created] = await tx
    .insert(planVersion)
    .values({ userId, planWeekId: current.weekId, version })
    .returning({ id: planVersion.id });
  const slotIds = result.origins.map((index) => current.slotIds[index]);
  await storeSessions(tx, userId, current.weekId, created.id, result.week.sessions, slotIds);
  if (result.excludedDates.length > 0) {
    await tx
      .insert(planDayExclusion)
      .values(result.excludedDates.map((date) => ({ userId, date })))
      .onConflictDoNothing();
  }
  await tx
    .update(planWeek)
    .set({ currentVersion: version })
    .where(and(eq(planWeek.id, current.weekId), eq(planWeek.userId, userId)));

  const todayIndex = result.week.sessions.findIndex((session) => session.date === today);
  return { status: "applied", version, todaySlotId: todayIndex >= 0 ? slotIds[todayIndex] : null };
}

/** An exercise in a coming session, with the muscles it trains (Story 4.4). */
export type UpcomingExercise = { name: string; primaryMuscles: string[] };

/**
 * The exercises of the unlogged strength sessions from today in the current week, in date order,
 * for the swap offer after pain in a body part (Story 4.4, AD-11).
 */
export async function upcomingExercises(userId: string, now: Date): Promise<UpcomingExercise[]> {
  if (!(await ensureCurrentWeek(userId, now))) return [];
  const today = toOsloDate(now);
  const current = await readCurrent(getDb(), userId, today, false);
  if (!current) return [];
  const logged = new Set(await getLoggedSlotIds(userId, current.slotIds));
  const library = getExercises();
  return current.week.sessions
    .flatMap((session, index) =>
      session.kind === "strength" && session.date >= today && !logged.has(current.slotIds[index])
        ? session.exercises
        : [],
    )
    .flatMap((planned) => {
      const exercise = library.find((e) => e.id === planned.exerciseId);
      return exercise ? [{ name: exercise.nameNo, primaryMuscles: exercise.primaryMuscles }] : [];
    });
}
