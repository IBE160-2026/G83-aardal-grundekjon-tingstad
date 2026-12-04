import "server-only";

import { and, desc, eq, lt } from "drizzle-orm";

import { getProfile, type ProfileInput } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { planVersion, planWeek, program, sessionSlot, versionSession } from "@/shared/db/schema";
import {
  type EngineProfile,
  generateFirstWeek,
  generateNextWeek,
  type PlannedExercise,
  type PlannedSession,
  type WeekPlan,
} from "@/shared/engine/plan";
import type {
  RunType,
  SessionsPerWeek,
  StrengthTemplate,
  Weekday,
} from "@/shared/engine/plan-constants";
import { type CalendarDate, isoWeekday, toOsloDate, weekStart } from "@/shared/lib/dates";

import { recordGoalFromLogs } from "./goal";
import { programLogs, runPaces } from "./history";
import { getExercises } from "./library";
import { isRenewalWeek, type SessionView } from "./view";

export type CurrentWeek = {
  weekStart: CalendarDate;
  /** The program's start date: days before it are not part of the first week. */
  programStart: CalendarDate;
  today: CalendarDate;
  focus: "strength" | "running";
  /**
   * True for every week after the program's first: Uke shows the new-week banner (Story 2.5).
   * False in week 9 of a strength program, where the program card takes its place (Story 2.7).
   */
  isNewWeek: boolean;
  /** Week 9 of a strength program without an answer: Uke shows the program card (R13). */
  programCard: boolean;
  /** The previous pace per run slot, «m:ss» per km (Story 3.5); missing the first time. */
  paces: Record<string, string>;
  sessions: SessionView[];
};

export type SessionDetail = SessionView & {
  exercises: {
    exerciseId: string;
    name: string;
    sets: number;
    reps: number;
    bodyweight: boolean;
    /** The load stored on the plan for this session: the recommended load (Story 3.5). */
    load: number | null;
    /**
     * A new program's guidance (R13, Story 2.7b): the exercise this one took over for, by name,
     * and the load last lifted in it. Null when there is none, also on older plans.
     */
    guide: { name: string; loadKg: number } | null;
  }[];
};

/** The profile in the engine's plain shape; the profile schema already guarantees 2–5 sessions. */
export function toEngineProfile(profile: ProfileInput): EngineProfile {
  return {
    ...profile,
    sessionsPerWeek: profile.sessionsPerWeek as SessionsPerWeek,
  } as EngineProfile;
}

export type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

/**
 * The latest week of the program before `monday`, at its current version, in the engine's shape.
 * An empty week when there is none, so the engine falls back to the starting values.
 */
async function previousWeek(
  tx: Tx,
  userId: string,
  programId: string,
  monday: CalendarDate,
): Promise<WeekPlan> {
  const [latest] = await tx
    .select({ id: planWeek.id, weekStart: planWeek.weekStart, version: planWeek.currentVersion })
    .from(planWeek)
    .where(
      and(
        eq(planWeek.userId, userId),
        eq(planWeek.programId, programId),
        lt(planWeek.weekStart, monday),
      ),
    )
    .orderBy(desc(planWeek.weekStart))
    .limit(1);
  if (!latest) return { weekStart: monday, sessions: [], fastShortRunKm: null };

  const rows = await tx
    .select({ session: versionSession })
    .from(versionSession)
    .innerJoin(planVersion, eq(planVersion.id, versionSession.planVersionId))
    .where(
      and(
        eq(versionSession.userId, userId),
        eq(planVersion.planWeekId, latest.id),
        eq(planVersion.version, latest.version),
      ),
    );
  const sessions = rows
    .map(({ session }) => toPlannedSession(session))
    .sort((a, b) => a.date.localeCompare(b.date));
  return { weekStart: latest.weekStart, sessions, fastShortRunKm: null };
}

/** A stored version session in the engine's shape; `nameKey` is the template or the run type. */
export function toPlannedSession(row: typeof versionSession.$inferSelect): PlannedSession {
  const weekday = isoWeekday(row.date) as Weekday;
  if (row.kind === "run") {
    return {
      kind: "run",
      date: row.date,
      weekday,
      runType: row.nameKey as RunType,
      distanceKm: row.distanceKm ?? 0,
      ...(row.fullDistanceKm === null ? {} : { fullDistanceKm: row.fullDistanceKm }),
    };
  }
  return {
    kind: "strength",
    date: row.date,
    weekday,
    template: row.nameKey as StrengthTemplate,
    exercises: (row.exercises ?? []) as PlannedExercise[],
  };
}

/**
 * Makes sure the plan week that contains today exists (AD-7) and returns whether it does. Creates
 * the user's program from today if there is none, and the engine's version 1 of the week: the
 * first week from the profile, a later week from the latest earlier week (Story 2.5). Only the
 * week that contains today is created, so skipped weeks are never filled in. Idempotent and
 * race-safe: two simultaneous calls create one program, one week and one version, because the
 * unique keys make the second insert wait and then do nothing. A user without a profile gets
 * nothing.
 */
export async function ensureCurrentWeek(userId: string, now: Date): Promise<boolean> {
  const today = toOsloDate(now);
  const profile = await getProfile(userId);
  if (!profile) return false;

  return getDb().transaction(async (tx) => {
    const findProgram = () =>
      tx
        .select()
        .from(program)
        .where(and(eq(program.userId, userId), eq(program.isCurrent, true)))
        .limit(1)
        .then((rows) => rows[0]);

    let current = await findProgram();
    if (!current) {
      await tx
        .insert(program)
        .values({ userId, focus: profile.focus, startedOn: today })
        .onConflictDoNothing();
      current = await findProgram();
    }
    if (!current) return false;

    const monday = weekStart(today);
    const [existing] = await tx
      .select({ id: planWeek.id })
      .from(planWeek)
      .where(
        and(
          eq(planWeek.userId, userId),
          eq(planWeek.programId, current.id),
          eq(planWeek.weekStart, monday),
        ),
      )
      .limit(1);
    if (existing) return true;

    const [created] = await tx
      .insert(planWeek)
      .values({ userId, programId: current.id, weekStart: monday })
      .onConflictDoNothing()
      .returning({ id: planWeek.id });
    // Another request created the week while this one waited: nothing more to do.
    if (!created) return true;

    const isFirstWeek = monday === weekStart(current.startedOn);
    const week = isFirstWeek
      ? generateFirstWeek({
          profile: toEngineProfile(profile),
          exercises: getExercises(),
          programStart: current.startedOn,
          today,
        })
      : generateNextWeek({
          previous: await previousWeek(tx, userId, current.id, monday),
          profile: toEngineProfile(profile),
          exercises: getExercises(),
          weekStart: monday,
          fastShortRunKm: current.fastShortRunKm,
          logs: await programLogs(userId, current.id, today),
        });
    const [version] = await tx
      .insert(planVersion)
      .values({ userId, planWeekId: created.id, version: 1 })
      .returning({ id: planVersion.id });
    if (isFirstWeek && week.fastShortRunKm !== null) {
      await tx
        .update(program)
        .set({ fastShortRunKm: week.fastShortRunKm })
        .where(and(eq(program.id, current.id), eq(program.userId, userId)));
    }
    await storeSessions(tx, userId, created.id, version.id, week.sessions);
    return true;
  });
}

/**
 * Stores the sessions of one version of a week. Each session takes the next id from `slotIds`
 * (AD-8: a slot keeps its id across versions); a new slot is made where the id is missing.
 */
export async function storeSessions(
  tx: Tx,
  userId: string,
  planWeekId: string,
  planVersionId: string,
  sessions: readonly PlannedSession[],
  slotIds: readonly (string | undefined)[] = [],
): Promise<void> {
  const free = [...slotIds];
  for (const session of sessions) {
    let slotId = free.shift();
    if (!slotId) {
      const [slot] = await tx
        .insert(sessionSlot)
        .values({ userId, planWeekId })
        .returning({ id: sessionSlot.id });
      slotId = slot.id;
    }
    await tx.insert(versionSession).values({
      planVersionId,
      sessionSlotId: slotId,
      userId,
      date: session.date,
      kind: session.kind,
      nameKey: session.kind === "strength" ? session.template : session.runType,
      exercises: session.kind === "strength" ? session.exercises : null,
      distanceKm: session.kind === "run" ? session.distanceKm : null,
      fullDistanceKm: session.kind === "run" ? (session.fullDistanceKm ?? null) : null,
    });
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type SessionRow = typeof versionSession.$inferSelect & { slotId: string };

function toSessionView(row: SessionRow): SessionView {
  return {
    slotId: row.slotId,
    date: row.date,
    weekday: isoWeekday(row.date),
    kind: row.kind as SessionView["kind"],
    nameKey: row.nameKey,
    distanceKm: row.distanceKm,
  };
}

/**
 * This week's plan for the user: calls `ensureCurrentWeek` first, then reads the current version
 * of the week that contains today. Null when the user has no profile or no plan week yet.
 */
export async function getCurrentWeek(userId: string, now: Date): Promise<CurrentWeek | null> {
  if (!(await ensureCurrentWeek(userId, now))) return null;
  const today = toOsloDate(now);
  const db = getDb();

  const [week] = await db
    .select({
      id: planWeek.id,
      weekStart: planWeek.weekStart,
      currentVersion: planWeek.currentVersion,
      programId: program.id,
      programStart: program.startedOn,
      focus: program.focus,
      renewalAnswer: program.renewalAnswer,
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
  if (!week) return null;

  const rows = await db
    .select({ session: versionSession, slotId: versionSession.sessionSlotId })
    .from(versionSession)
    .innerJoin(planVersion, eq(planVersion.id, versionSession.planVersionId))
    .where(
      and(
        eq(versionSession.userId, userId),
        eq(planVersion.planWeekId, week.id),
        eq(planVersion.version, week.currentVersion),
      ),
    );

  const sessions = rows
    .map(({ session, slotId }) => toSessionView({ ...session, slotId }))
    .sort((a, b) => a.date.localeCompare(b.date));
  // A run finished by the midnight rule never passed «Fullfør», so the goal is checked here (R14).
  if (week.focus === "running") await recordGoalFromLogs(userId, week.programId, today);
  const paces =
    week.focus === "running"
      ? await runPaces(
          userId,
          week.programId,
          sessions.map((s) => ({ slotId: s.slotId, date: s.date, runType: s.nameKey })),
          today,
        )
      : {};

  return {
    weekStart: week.weekStart,
    programStart: week.programStart,
    today,
    focus: week.focus as CurrentWeek["focus"],
    isNewWeek:
      week.weekStart > weekStart(week.programStart) &&
      !isRenewalWeek(week.focus, week.programStart, now),
    programCard: isRenewalWeek(week.focus, week.programStart, now) && week.renewalAnswer === null,
    paces,
    sessions,
  };
}

/**
 * One of the user's sessions at its week's current version, or null if the slot is not theirs or
 * not found. Any of the user's weeks, not only the current one.
 */
export async function getSession(userId: string, slotId: string): Promise<SessionDetail | null> {
  // A path that is not a UUID can never match; Postgres would reject it with an error.
  if (!UUID_PATTERN.test(slotId)) return null;
  const db = getDb();
  const [row] = await db
    .select({ session: versionSession, slotId: sessionSlot.id })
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
    .where(
      and(
        eq(sessionSlot.id, slotId),
        eq(sessionSlot.userId, userId),
        eq(planWeek.userId, userId),
        eq(versionSession.userId, userId),
      ),
    )
    .limit(1);
  if (!row) return null;

  const library = getExercises();
  const nameOf = (id: string) => library.find((e) => e.id === id)?.nameNo ?? id;
  const exercises = (row.session.exercises ?? []).map((planned) => ({
    exerciseId: planned.exerciseId,
    name: nameOf(planned.exerciseId),
    sets: planned.sets,
    reps: planned.reps,
    bodyweight: planned.bodyweight,
    load: planned.load ?? null,
    guide: planned.guide
      ? { name: nameOf(planned.guide.exerciseId), loadKg: planned.guide.loadKg }
      : null,
  }));
  return { ...toSessionView({ ...row.session, slotId: row.slotId }), exercises };
}
