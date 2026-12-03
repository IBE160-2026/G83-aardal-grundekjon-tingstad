import "server-only";

import { and, eq } from "drizzle-orm";

import { type ProfileInput, saveProfile } from "@/features/profile/api";
import { getLoggedSlotIds } from "@/features/logging/api";
import { getDb } from "@/shared/db/client";
import { planVersion, planWeek, program, versionSession } from "@/shared/db/schema";
import {
  changedDays,
  generateFirstWeek,
  replanWeek,
  type PlannedSession,
  type WeekPlan,
} from "@/shared/engine/plan";
import type { SessionsPerWeek } from "@/shared/engine/plan-constants";
import { type CalendarDate, toOsloDate, weekStart } from "@/shared/lib/dates";

import { getExercises } from "./library";
import { changeLines, LATER_SESSION_COUNT, NO_PLAN_CHANGES } from "./view";
import {
  ensureCurrentWeek,
  storeSessions,
  toEngineProfile,
  toPlannedSession,
  type Tx,
} from "./week";

// Replanning after a profile change (Story 2.6, FR3, AD-7, AD-8). A change of focus or running
// goal starts a new program from today (R13); any other change makes a new version of the current
// week from today. The preview and the change are computed by the same code, so the dialog shows
// exactly what is stored.

export type ReplanPreview = {
  /** The version the preview is built on, `planWeekId:version`; sent back with the change. */
  base: string;
  /** Before → after lines, or one line saying nothing changes this week. */
  lines: string[];
};

export type ReplanResult = "changed" | "unchanged" | "stale";

/** A new focus or a new running goal starts a new program (AD-7, R13). */
export function startsNewProgram(before: ProfileInput, after: ProfileInput): boolean {
  if (before.focus !== after.focus) return true;
  return before.focus === "running" && after.focus === "running" && before.goal !== after.goal;
}

export type CurrentPlan = {
  programId: string;
  programStart: CalendarDate;
  fastShortRunKm: number | null;
  weekId: string;
  version: number;
  week: WeekPlan;
  slotIds: string[];
};

/** The current program's week that contains today, at its current version. */
export async function readCurrent(
  db: Tx | ReturnType<typeof getDb>,
  userId: string,
  today: CalendarDate,
  lock: boolean,
): Promise<CurrentPlan | null> {
  const query = db
    .select({
      programId: program.id,
      programStart: program.startedOn,
      fastShortRunKm: program.fastShortRunKm,
      weekId: planWeek.id,
      version: planWeek.currentVersion,
    })
    .from(planWeek)
    .innerJoin(program, eq(program.id, planWeek.programId))
    .where(
      and(
        eq(planWeek.userId, userId),
        eq(program.userId, userId),
        eq(program.isCurrent, true),
        eq(planWeek.weekStart, weekStart(today)),
      ),
    )
    .limit(1);
  // Locking the rows makes a second change wait for the first and then see it as stale.
  const [row] = lock ? await query.for("update") : await query;
  if (!row) return null;

  const rows = await db
    .select({ session: versionSession })
    .from(versionSession)
    .innerJoin(planVersion, eq(planVersion.id, versionSession.planVersionId))
    .where(
      and(
        eq(versionSession.userId, userId),
        eq(planVersion.planWeekId, row.weekId),
        eq(planVersion.version, row.version),
      ),
    );
  const sorted = rows
    .map(({ session }) => ({ slotId: session.sessionSlotId, planned: toPlannedSession(session) }))
    .sort((a, b) => a.planned.date.localeCompare(b.planned.date));
  return {
    ...row,
    week: {
      weekStart: weekStart(today),
      sessions: sorted.map((s) => s.planned),
      fastShortRunKm: row.fastShortRunKm,
    },
    slotIds: sorted.map((s) => s.slotId),
  };
}

type Plan =
  | { kind: "program"; before: WeekPlan; after: WeekPlan }
  | { kind: "version"; before: WeekPlan; after: WeekPlan };

/** The dates from today whose session has a log, in progress or finished (AD-8). */
async function loggedDatesFrom(
  userId: string,
  current: CurrentPlan,
  today: CalendarDate,
): Promise<CalendarDate[]> {
  const logged = new Set(await getLoggedSlotIds(userId, current.slotIds));
  return current.week.sessions
    .filter((session, index) => session.date >= today && logged.has(current.slotIds[index]))
    .map((session) => session.date);
}

function planChange(
  current: CurrentPlan,
  before: ProfileInput,
  after: ProfileInput,
  today: CalendarDate,
  loggedDates: readonly CalendarDate[],
): Plan {
  if (startsNewProgram(before, after)) {
    const next = generateFirstWeek({
      profile: toEngineProfile(after),
      exercises: getExercises(),
      programStart: today,
      today,
    });
    // The old program's days before today are history, not part of the new week.
    const remaining = current.week.sessions.filter((s) => s.date >= today);
    return { kind: "program", before: { ...current.week, sessions: remaining }, after: next };
  }
  const next = replanWeek({
    current: current.week,
    profile: toEngineProfile(after),
    previousSessionsPerWeek: before.sessionsPerWeek as SessionsPerWeek,
    exercises: getExercises(),
    programStart: current.programStart,
    today,
    // Null makes the engine work the fast short run out again from the new profile.
    fastShortRunKm: changesLongestRun(before, after) ? null : current.fastShortRunKm,
    loggedDates,
  });
  return { kind: "version", before: current.week, after: next };
}

/**
 * A changed longest run gives the program a new fixed fast short run, up or down (R7), so the fast
 * run is never longer than the new limit (code review Epic 2, decision 2026-12-03).
 */
export function changesLongestRun(before: ProfileInput, after: ProfileInput): boolean {
  return (
    before.focus === "running" &&
    after.focus === "running" &&
    before.longestRunKm !== after.longestRunKm
  );
}

function linesFor(plan: Plan, before: ProfileInput, after: ProfileInput): string[] {
  const library = getExercises();
  const name = (id: string) => library.find((e) => e.id === id)?.nameNo ?? id;
  const lines = changedDays(plan.before, plan.after).flatMap((change) => changeLines(change, name));
  const result = lines.length > 0 ? lines : [NO_PLAN_CHANGES];
  if (plan.kind === "version" && before.sessionsPerWeek !== after.sessionsPerWeek) {
    result.push(LATER_SESSION_COUNT);
  }
  return result;
}

/**
 * What a profile change would do to this week: the lines for the confirmation dialog and the
 * version they are built on. Null when the user has no profile or no week yet.
 */
export async function previewReplan(
  userId: string,
  before: ProfileInput,
  after: ProfileInput,
  now: Date,
): Promise<ReplanPreview | null> {
  if (!(await ensureCurrentWeek(userId, now))) return null;
  const today = toOsloDate(now);
  const current = await readCurrent(getDb(), userId, today, false);
  if (!current) return null;
  const plan = planChange(
    current,
    before,
    after,
    today,
    await loggedDatesFrom(userId, current, today),
  );
  return { base: `${current.weekId}:${current.version}`, lines: linesFor(plan, before, after) };
}

/**
 * Applies a confirmed profile change to the plan and saves the new profile, in one transaction, so
 * the plan and the profile never disagree (code review Epic 2, decision 2026-12-03). `base` is the
 * version the user saw in the dialog; if the week has changed since, nothing happens and the
 * result is `stale`, so a double submit or an old form makes at most one change (NFR9).
 */
export async function replanFromToday(
  userId: string,
  change: { before: ProfileInput; after: ProfileInput; base: string; now: Date },
): Promise<ReplanResult> {
  const { before, after, base, now } = change;
  if (!(await ensureCurrentWeek(userId, now))) return "stale";
  const today = toOsloDate(now);

  return getDb().transaction(async (tx) => {
    const current = await readCurrent(tx, userId, today, true);
    if (!current || `${current.weekId}:${current.version}` !== base) return "stale";
    const result = await applyPlan(tx, userId, current, before, after, today);
    // Last in the same transaction: if the profile cannot be saved, the plan change is undone too.
    await saveProfile(userId, after, tx);
    return result;
  });
}

async function applyPlan(
  tx: Tx,
  userId: string,
  current: CurrentPlan,
  before: ProfileInput,
  after: ProfileInput,
  today: CalendarDate,
): Promise<"changed" | "unchanged"> {
  const loggedDates = await loggedDatesFrom(userId, current, today);
  const plan = planChange(current, before, after, today, loggedDates);
  if (plan.kind === "program") {
    await startProgram(tx, userId, current.programId, after, plan.after, today);
    return "changed";
  }
  // The later weeks read the fast short run from the program, also when no day this week changes.
  if (plan.after.fastShortRunKm !== current.fastShortRunKm) {
    await tx
      .update(program)
      .set({ fastShortRunKm: plan.after.fastShortRunKm })
      .where(and(eq(program.id, current.programId), eq(program.userId, userId)));
  }
  if (changedDays(plan.before, plan.after).length === 0) return "unchanged";

  const version = current.version + 1;
  const [created] = await tx
    .insert(planVersion)
    .values({ userId, planWeekId: current.weekId, version })
    .returning({ id: planVersion.id });
  await storeSessions(
    tx,
    userId,
    current.weekId,
    created.id,
    plan.after.sessions,
    slotOrder(current, plan.after.sessions, today, loggedDates),
  );
  await tx
    .update(planWeek)
    .set({ currentVersion: version })
    .where(and(eq(planWeek.id, current.weekId), eq(planWeek.userId, userId)));
  return "changed";
}

/**
 * The slot ids for the new version's sessions in date order (AD-8): a session before today, or a
 * logged one from today, keeps the slot of the session on its date; the other sessions from today
 * take the old unlogged slots from today in date order. `undefined` where no old slot is left, so
 * `storeSessions` makes a new slot for that session only; an unused old slot gets no row.
 */
function slotOrder(
  current: CurrentPlan,
  sessions: readonly PlannedSession[],
  today: CalendarDate,
  loggedDates: readonly CalendarDate[],
): (string | undefined)[] {
  const keepsSlot = (date: CalendarDate) => date < today || loggedDates.includes(date);
  const later = current.slotIds.filter((_, i) => !keepsSlot(current.week.sessions[i].date));
  const ids: (string | undefined)[] = [];
  for (const session of sessions) {
    if (keepsSlot(session.date)) {
      const index = current.week.sessions.findIndex((s) => s.date === session.date);
      ids.push(index < 0 ? undefined : current.slotIds[index]);
    } else {
      ids.push(later.shift());
    }
  }
  return ids;
}

/** A new program from today replaces the current one, with its first week (AD-7, AD-13, R13). */
export async function startProgram(
  tx: Tx,
  userId: string,
  oldProgramId: string,
  profile: ProfileInput,
  week: WeekPlan,
  today: CalendarDate,
): Promise<void> {
  await tx
    .update(program)
    .set({ isCurrent: false })
    .where(and(eq(program.id, oldProgramId), eq(program.userId, userId)));
  const [created] = await tx
    .insert(program)
    .values({
      userId,
      focus: profile.focus,
      startedOn: today,
      fastShortRunKm: week.fastShortRunKm,
    })
    .returning({ id: program.id });
  const [newWeek] = await tx
    .insert(planWeek)
    .values({ userId, programId: created.id, weekStart: weekStart(today) })
    .returning({ id: planWeek.id });
  const [version] = await tx
    .insert(planVersion)
    .values({ userId, planWeekId: newWeek.id, version: 1 })
    .returning({ id: planVersion.id });
  await storeSessions(tx, userId, newWeek.id, version.id, week.sessions);
}
