import { randomUUID } from "node:crypto";

import { eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { getActiveSlotId, getLoggingSession, getRunSession } from "@/features/logging/api";
import { finishSession, getFinishContext, getFinishedSlotIds } from "@/features/logging/finish";
import { logSet, logSets, removeSet } from "@/features/logging/log";
import { saveRun } from "@/features/logging/run";
import { getHistory, getHistoryDetail } from "@/features/logging/journal";
import { getFinishedSummary } from "@/features/logging/summary";
import { getCurrentWeek } from "@/features/plan/api";
import { saveProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { program, runLog, sessionLog, setLog, user } from "@/shared/db/schema";

// Story 3.1: logging a strength session set by set (FR7, AD-8, NFR9, NFR11). Runs against the
// compose Postgres; skipped without DATABASE_URL, but never skipped in CI.
const DATABASE_URL = process.env.DATABASE_URL;
if (process.env.CI && !DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set in CI: the integration tests may not be skipped there.",
  );
}

const DOMAIN = `logging-${randomUUID().slice(0, 8)}.flexpt.test`;
// Profile A trains Tuesday and Thursday; the program starts on Tuesday 24 November 2026.
const TUESDAY = new Date("2026-11-24T10:00:00Z");
const THURSDAY = new Date("2026-11-26T10:00:00Z");
const GYM = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 2,
  equipment: "gym",
} as const;
// At home on Monday 23 November: bodyweight exercises.
const MONDAY = new Date("2026-11-23T10:00:00Z");
const HOME = { ...GYM, sessionsPerWeek: 3, equipment: "home" } as const;
// The home profile trains Monday, Wednesday and Saturday.
const WEDNESDAY_HOME = new Date("2026-11-25T10:00:00Z");

type Profile = typeof GYM | typeof HOME;

async function userWithSession(profile: Profile = GYM, now = TUESDAY) {
  const id = randomUUID();
  await getDb()
    .insert(user)
    .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
  await saveProfile(id, profile);
  const week = await getCurrentWeek(id, now);
  const slotId = week!.sessions[0].slotId;
  const session = await getLoggingSession(id, slotId, now);
  return { id, slotId, session: session! };
}

const setsOf = (userId: string) =>
  getDb()
    .select({
      exerciseId: setLog.exerciseId,
      setNumber: setLog.setNumber,
      reps: setLog.reps,
      loadKg: setLog.loadKg,
    })
    .from(setLog)
    .where(eq(setLog.userId, userId));

describe.skipIf(!DATABASE_URL)("logging a strength session (Story 3.1)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("lists today's exercises as not started and marks them all first time", async () => {
    const { session } = await userWithSession();
    expect(session.active).toBe(true);
    expect(session.status).toBe("not_started");
    expect(session.exercises.every((e) => e.status === "not_started")).toBe(true);
    expect(session.firstTime).toEqual(session.exercises.map((e) => e.exerciseId));
  });

  it("starts the session log with the first set, and the same post twice stores one set", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    const set = { slotId, exerciseId, setNumber: 1, load: "20,5", reps: "10" };

    expect(await logSet(id, set, TUESDAY)).toEqual({ ok: true, data: { setNumber: 1 } });
    expect(await logSet(id, set, TUESDAY)).toEqual({ ok: true, data: { setNumber: 1 } });

    expect(await setsOf(id)).toEqual([{ exerciseId, setNumber: 1, reps: 10, loadKg: 20.5 }]);
    const after = await getLoggingSession(id, slotId, TUESDAY);
    expect(after?.status).toBe("in_progress");
    expect(after?.exercises[0]).toMatchObject({ status: "in_progress", nextSetNumber: 2 });
    expect(await getActiveSlotId(id, TUESDAY)).toBe(slotId);
  });

  it("changes a logged set, allows 0 reps, and rejects a gap", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);

    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 0 }, TUESDAY);
    expect((await setsOf(id))[0].reps).toBe(0);

    expect(
      await logSet(id, { slotId, exerciseId, setNumber: 3, load: 20, reps: 8 }, TUESDAY),
    ).toMatchObject({ ok: false, code: "invalid_input" });
  });

  it("rejects negative and non-numeric values on the server with the field message", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    const base = { slotId, exerciseId, setNumber: 1 };
    expect(await logSet(id, { ...base, load: 20, reps: "-1" }, TUESDAY)).toMatchObject({
      ok: false,
      fieldErrors: { reps: "Reps kan ikke være negativt." },
    });
    expect(await logSet(id, { ...base, load: "abc", reps: 8 }, TUESDAY)).toMatchObject({
      ok: false,
      fieldErrors: { load: "Skriv et tall." },
    });
    expect(await logSet(id, { ...base, load: null, reps: 8 }, TUESDAY)).toMatchObject({
      ok: false,
      fieldErrors: { load: "Skriv en vekt." },
    });
    expect(await setsOf(id)).toEqual([]);
    expect(await getDb().select().from(sessionLog).where(eq(sessionLog.userId, id))).toEqual([]);
  });

  it("logs reps only for a bodyweight exercise", async () => {
    const { id, slotId, session } = await userWithSession(HOME, MONDAY);
    const bodyweight = session.exercises.find((e) => e.bodyweight)!;
    const base = { slotId, exerciseId: bodyweight.exerciseId, setNumber: 1 };
    expect(await logSet(id, { ...base, load: 10, reps: 12 }, MONDAY)).toMatchObject({
      ok: false,
      fieldErrors: { load: "Skriv ingen vekt for kroppsvektøvelser." },
    });
    expect((await logSet(id, { ...base, load: null, reps: 12 }, MONDAY)).ok).toBe(true);
    expect((await setsOf(id))[0]).toMatchObject({ loadKg: null, reps: 12 });
  });

  it("removes a set and moves the later sets down one number", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    for (const [setNumber, reps] of [
      [1, 10],
      [2, 9],
      [3, 8],
    ]) {
      await logSet(id, { slotId, exerciseId, setNumber, load: 20, reps }, TUESDAY);
    }
    expect((await removeSet(id, { slotId, exerciseId, setNumber: 1 }, TUESDAY)).ok).toBe(true);
    expect((await removeSet(id, { slotId, exerciseId, setNumber: 3 }, TUESDAY)).ok).toBe(true);
    const sets = (await setsOf(id)).sort((a, b) => a.setNumber - b.setNumber);
    expect(sets.map((s) => [s.setNumber, s.reps])).toEqual([
      [1, 9],
      [2, 8],
    ]);
  });

  it("moves to the next unfinished exercise after the last set, and to the overview at the end", async () => {
    const { id, slotId, session } = await userWithSession();
    const [first, second] = session.exercises;
    const logAll = async (exercise: (typeof session.exercises)[number]) => {
      let last;
      for (let setNumber = 1; setNumber <= exercise.sets; setNumber++) {
        last = await logSet(
          id,
          {
            slotId,
            exerciseId: exercise.exerciseId,
            setNumber,
            load: exercise.bodyweight ? null : 20,
            reps: 10,
          },
          TUESDAY,
        );
      }
      return last;
    };

    expect(await logAll(first)).toEqual({
      ok: true,
      data: { setNumber: first.sets, next: second.exerciseId },
    });
    let last;
    for (const exercise of session.exercises.slice(1)) last = await logAll(exercise);
    expect(last).toMatchObject({ ok: true, data: { next: null } });
    const done = await getLoggingSession(id, slotId, TUESDAY);
    expect(done?.exercises.every((e) => e.status === "done")).toBe(true);
  });

  it("restores the session from the database: same exercise, next set", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[1].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 30, reps: 8 }, TUESDAY);

    // A fresh read, as after locking the phone or reloading the page.
    const restored = await getLoggingSession(id, slotId, TUESDAY);
    const exercise = restored?.exercises.find((e) => e.exerciseId === exerciseId);
    expect(exercise).toMatchObject({
      nextSetNumber: 2,
      logged: [{ setNumber: 1, loadKg: 30, reps: 8 }],
    });
  });

  it("logs only today's session, and only the user's own", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    const set = { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 };
    expect(await logSet(id, set, THURSDAY)).toMatchObject({ ok: false, code: "not_today" });
    const other = await userWithSession();
    expect(await logSet(other.id, set, TUESDAY)).toMatchObject({ ok: false, code: "not_found" });
    expect(await getLoggingSession(other.id, slotId, TUESDAY)).toBeNull();
  });

  it("rejects every change to a finished session log", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);
    await getDb().update(sessionLog).set({ status: "finished" }).where(eq(sessionLog.userId, id));

    expect(
      await logSet(id, { slotId, exerciseId, setNumber: 2, load: 20, reps: 10 }, TUESDAY),
    ).toMatchObject({ ok: false, code: "finished" });
    expect(await removeSet(id, { slotId, exerciseId, setNumber: 1 }, TUESDAY)).toMatchObject({
      ok: false,
      code: "finished",
    });
    expect((await getLoggingSession(id, slotId, TUESDAY))?.active).toBe(false);
  });

  it("no longer shows the hint for an exercise logged in an earlier session", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);
    const week = await getCurrentWeek(id, THURSDAY);
    const thursday = await getLoggingSession(id, week!.sessions[1].slotId, THURSDAY);
    expect(thursday?.firstTime).not.toContain(exerciseId);
  });
});

// Story 3.5 del 2: the demo history logs a whole session's sets in one request, with the same
// rules as logSet. One request per set took close to two minutes against the published database.
describe.skipIf(!DATABASE_URL)("logging several sets at once (logSets)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  const allSets = (session: Awaited<ReturnType<typeof userWithSession>>["session"]) =>
    session.exercises.flatMap((e) =>
      Array.from({ length: e.sets }, (_, i) => ({
        exerciseId: e.exerciseId,
        setNumber: i + 1,
        load: e.bodyweight ? null : 20,
        reps: 10,
      })),
    );

  it("logs every set of the session in one call, and the same call twice stores them once", async () => {
    const { id, slotId, session } = await userWithSession();
    const sets = allSets(session);

    expect(await logSets(id, { slotId, sets }, TUESDAY)).toEqual({
      ok: true,
      data: { count: sets.length },
    });
    expect(await logSets(id, { slotId, sets }, TUESDAY)).toMatchObject({ ok: true });

    expect(await setsOf(id)).toHaveLength(sets.length);
    const after = await getLoggingSession(id, slotId, TUESDAY);
    expect(after?.status).toBe("in_progress");
    expect(after?.exercises.every((e) => e.status === "done")).toBe(true);
  });

  it("changes a logged set and continues after the sets logged one by one", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);

    const sets = [
      { exerciseId, setNumber: 1, load: 25, reps: 8 },
      { exerciseId, setNumber: 2, load: 25, reps: 7 },
    ];
    expect((await logSets(id, { slotId, sets }, TUESDAY)).ok).toBe(true);
    const stored = (await setsOf(id)).sort((a, b) => a.setNumber - b.setNumber);
    expect(stored.map((s) => [s.setNumber, s.loadKg, s.reps])).toEqual([
      [1, 25, 8],
      [2, 25, 7],
    ]);
  });

  it("stores nothing when one set is wrong: a gap, a repeat, a bad value or a set too many", async () => {
    const { id, slotId, session } = await userWithSession();
    const first = session.exercises[0];
    const set = (setNumber: number, extra: object = {}) => ({
      exerciseId: first.exerciseId,
      setNumber,
      load: 20,
      reps: 10,
      ...extra,
    });

    for (const sets of [
      [set(1), set(3)],
      [set(1), set(1)],
      [set(1), set(2, { reps: "-1" })],
      [set(first.sets + 1)],
    ]) {
      expect(await logSets(id, { slotId, sets }, TUESDAY)).toMatchObject({
        ok: false,
        code: "invalid_input",
      });
    }
    expect(await logSets(id, { slotId, sets: [] }, TUESDAY)).toMatchObject({ ok: false });
    expect(await setsOf(id)).toEqual([]);
    expect(await getDb().select().from(sessionLog).where(eq(sessionLog.userId, id))).toEqual([]);
  });

  it("logs only today's own session, and never a finished one", async () => {
    const { id, slotId, session } = await userWithSession();
    const sets = allSets(session);
    expect(await logSets(id, { slotId, sets }, THURSDAY)).toMatchObject({
      ok: false,
      code: "not_today",
    });
    const other = await userWithSession();
    expect(await logSets(other.id, { slotId, sets }, TUESDAY)).toMatchObject({
      ok: false,
      code: "not_found",
    });

    await logSets(id, { slotId, sets: sets.slice(0, 1) }, TUESDAY);
    await getDb().update(sessionLog).set({ status: "finished" }).where(eq(sessionLog.userId, id));
    expect(await logSets(id, { slotId, sets }, TUESDAY)).toMatchObject({
      ok: false,
      code: "finished",
    });
    expect(await setsOf(id)).toHaveLength(1);
  });
});

// Story 3.2: logging a run's distance and time (FR7, NFR9, NFR11). Profile C runs Monday,
// Wednesday and Saturday; the program starts on Monday 23 November 2026.
describe.skipIf(!DATABASE_URL)("logging a run (Story 3.2)", () => {
  const RUNNER = {
    focus: "running",
    experience: "beginner",
    goal: "10k",
    longestRunKm: 3,
    sessionsPerWeek: 3,
  } as const;
  const WEDNESDAY = new Date("2026-11-25T10:00:00Z");

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  async function runner() {
    const id = randomUUID();
    await getDb()
      .insert(user)
      .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
    await saveProfile(id, RUNNER);
    const week = await getCurrentWeek(id, MONDAY);
    return { id, week: week! };
  }
  const runsOf = (userId: string) =>
    getDb()
      .select({ distanceKm: runLog.distanceKm, durationSeconds: runLog.durationSeconds })
      .from(runLog)
      .where(eq(runLog.userId, userId));

  it("shows today's run with nothing saved, and refuses a strength session or another user's run", async () => {
    const { id, week } = await runner();
    const slotId = week.sessions[0].slotId;
    expect(await getRunSession(id, slotId, MONDAY)).toMatchObject({
      active: true,
      status: "not_started",
      saved: null,
    });
    const other = await runner();
    expect(await getRunSession(other.id, slotId, MONDAY)).toBeNull();
    const lifter = await userWithSession();
    expect(await getRunSession(lifter.id, lifter.slotId, TUESDAY)).toBeNull();
  });

  it("saves distance and time once, starts the session log, and changes it when saved again", async () => {
    const { id, week } = await runner();
    const slotId = week.sessions[0].slotId;
    const run = { slotId, distance: "5,2", duration: "31:05" };

    expect(await saveRun(id, run, MONDAY)).toEqual({ ok: true, data: null });
    expect(await saveRun(id, run, MONDAY)).toEqual({ ok: true, data: null });
    expect(await runsOf(id)).toEqual([{ distanceKm: 5.2, durationSeconds: 1865 }]);
    expect(await getActiveSlotId(id, MONDAY)).toBe(slotId);

    await saveRun(id, { slotId, distance: 5.5, duration: "32:00" }, MONDAY);
    expect(await runsOf(id)).toEqual([{ distanceKm: 5.5, durationSeconds: 1920 }]);
    // Coming back shows the saved values from the database.
    expect(await getRunSession(id, slotId, MONDAY)).toMatchObject({
      status: "in_progress",
      saved: { distanceKm: 5.5, durationSeconds: 1920 },
    });
  });

  it("rejects invalid values with the field message and stores nothing", async () => {
    const { id, week } = await runner();
    const slotId = week.sessions[0].slotId;
    expect(await saveRun(id, { slotId, distance: "0", duration: "31:05" }, MONDAY)).toMatchObject({
      ok: false,
      fieldErrors: { distance: "Distansen må være mer enn 0 km." },
    });
    expect(await saveRun(id, { slotId, distance: "5", duration: "31:75" }, MONDAY)).toMatchObject({
      ok: false,
      fieldErrors: { duration: "Skriv tiden som min:sek, for eksempel 25:30." },
    });
    expect(
      await saveRun(id, { slotId, distance: "150", duration: "700:00" }, MONDAY),
    ).toMatchObject({
      ok: false,
      fieldErrors: {
        distance: "Distansen kan være høyst 100 km.",
        duration: "Tiden kan være høyst 600 minutter.",
      },
    });
    expect(await runsOf(id)).toEqual([]);
    expect(await getDb().select().from(sessionLog).where(eq(sessionLog.userId, id))).toEqual([]);
  });

  it("saves only today's run, and nothing once the session is finished", async () => {
    const { id, week } = await runner();
    const slotId = week.sessions[0].slotId;
    const run = { slotId, distance: "5", duration: "30:00" };
    expect(await saveRun(id, run, WEDNESDAY)).toMatchObject({ ok: false, code: "not_today" });

    await saveRun(id, run, MONDAY);
    await getDb().update(sessionLog).set({ status: "finished" }).where(eq(sessionLog.userId, id));
    expect(await saveRun(id, { ...run, distance: "6" }, MONDAY)).toMatchObject({
      ok: false,
      code: "finished",
    });
    expect(await getRunSession(id, slotId, MONDAY)).toMatchObject({ active: false });
  });
});

// Story 3.3: finishing a session with an effort, locking it, and the midnight rule (FR7, AD-8).
describe.skipIf(!DATABASE_URL)("finishing a session (Story 3.3)", () => {
  const RUNNER = {
    focus: "running",
    experience: "beginner",
    goal: "5k",
    longestRunKm: 3,
    sessionsPerWeek: 3,
  } as const;
  const WEDNESDAY = new Date("2026-11-25T10:00:00Z");

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  const logOf = async (userId: string) =>
    (await getDb().select().from(sessionLog).where(eq(sessionLog.userId, userId)))[0];

  it("finishes once with effort and note, derives the status, and locks the session", async () => {
    const { id, slotId, session } = await userWithSession();
    const [first] = session.exercises;
    await logSet(
      id,
      { slotId, exerciseId: first.exerciseId, setNumber: 1, load: 20, reps: 10 },
      TUESDAY,
    );
    await logSet(
      id,
      { slotId, exerciseId: first.exerciseId, setNumber: 2, load: 20, reps: 0 },
      TUESDAY,
    );

    const input = { slotId, effort: "ok", note: "  Tung siste runde  " };
    expect(await finishSession(id, input, TUESDAY)).toEqual({
      ok: true,
      data: { status: "partly_completed", goalReached: false },
    });
    expect(await finishSession(id, { ...input, effort: "hard" }, TUESDAY)).toMatchObject({
      ok: true,
    });
    expect(await logOf(id)).toMatchObject({
      status: "finished",
      effort: "ok",
      note: "Tung siste runde",
    });

    const set = { slotId, exerciseId: first.exerciseId, setNumber: 3, load: 20, reps: 10 };
    expect(await logSet(id, set, TUESDAY)).toMatchObject({ ok: false, code: "finished" });
    expect(
      await removeSet(id, { slotId, exerciseId: first.exerciseId, setNumber: 1 }, TUESDAY),
    ).toMatchObject({ ok: false, code: "finished" });
    expect(await getFinishContext(id, slotId, TUESDAY)).toMatchObject({ open: false });
    expect(await getFinishedSlotIds(id, [slotId], "2026-11-24")).toEqual([slotId]);
  });

  it("finishes a strength session with nothing logged as not completed", async () => {
    const { id, slotId } = await userWithSession();
    expect(await finishSession(id, { slotId, effort: "easy" }, TUESDAY)).toEqual({
      ok: true,
      data: { status: "not_completed", goalReached: false },
    });
  });

  it("counts every planned set with at least 1 rep as completed", async () => {
    const { id, slotId, session } = await userWithSession();
    for (const exercise of session.exercises) {
      for (let setNumber = 1; setNumber <= exercise.sets; setNumber++) {
        await logSet(
          id,
          {
            slotId,
            exerciseId: exercise.exerciseId,
            setNumber,
            load: exercise.bodyweight ? null : 20,
            reps: 8,
          },
          TUESDAY,
        );
      }
    }
    expect(await finishSession(id, { slotId, effort: "easy" }, TUESDAY)).toEqual({
      ok: true,
      data: { status: "completed", goalReached: false },
    });
  });

  it("requires an effort and a note of at most 500 characters, and stores nothing otherwise", async () => {
    const { id, slotId } = await userWithSession();
    expect(await finishSession(id, { slotId }, TUESDAY)).toMatchObject({
      ok: false,
      fieldErrors: { effort: "Velg hvor anstrengende økta var." },
    });
    expect(
      await finishSession(id, { slotId, effort: "ok", note: "x".repeat(501) }, TUESDAY),
    ).toMatchObject({ ok: false, fieldErrors: { note: "Notatet kan være høyst 500 tegn." } });
    expect(await finishSession(id, { slotId, effort: "medium" }, TUESDAY)).toMatchObject({
      ok: false,
    });
    expect(await logOf(id)).toBeUndefined();
  });

  it("counts a session left open as finished after midnight, and rejects changes to it", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);

    // Still open late on Tuesday, finished at midnight: read-time only, nothing is written.
    expect(await getFinishedSlotIds(id, [slotId], "2026-11-24")).toEqual([]);
    expect(await getFinishedSlotIds(id, [slotId], "2026-11-25")).toEqual([slotId]);
    expect((await getLoggingSession(id, slotId, WEDNESDAY))?.status).toBe("finished");
    expect(await logOf(id)).toMatchObject({ status: "in_progress", effort: null });

    // A change is rejected (here the log is moved to look started yesterday, as a session started
    // before midnight would be).
    await getDb()
      .update(sessionLog)
      .set({ startedOn: "2026-11-23" })
      .where(eq(sessionLog.userId, id));
    expect(
      await logSet(id, { slotId, exerciseId, setNumber: 2, load: 20, reps: 10 }, TUESDAY),
    ).toMatchObject({ ok: false, code: "finished" });
  });

  it("finishes a run only with a saved run, and records the running goal once (R14)", async () => {
    const id = randomUUID();
    await getDb()
      .insert(user)
      .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
    await saveProfile(id, RUNNER);
    const week = await getCurrentWeek(id, MONDAY);
    const slotId = week!.sessions[0].slotId;

    expect(await getFinishContext(id, slotId, MONDAY)).toMatchObject({
      open: true,
      needsRun: true,
    });
    expect(await finishSession(id, { slotId, effort: "ok" }, MONDAY)).toMatchObject({
      ok: false,
      code: "run_missing",
    });

    // The goal is 5 km: a run of 5,0 km reaches it.
    await saveRun(id, { slotId, distance: "5,0", duration: "30:00" }, MONDAY);
    expect(await finishSession(id, { slotId, effort: "ok" }, MONDAY)).toEqual({
      ok: true,
      data: { status: "completed", goalReached: true },
    });
    expect(await finishSession(id, { slotId, effort: "ok" }, MONDAY)).toMatchObject({ ok: true });
    const [row] = await getDb().select().from(program).where(eq(program.userId, id));
    expect(row.runningGoalReachedOn).toBe("2026-11-23");
    expect(await saveRun(id, { slotId, distance: "6", duration: "30:00" }, MONDAY)).toMatchObject({
      ok: false,
      code: "finished",
    });
  });

  it("finishes only today's own session", async () => {
    const { id, slotId } = await userWithSession();
    expect(await finishSession(id, { slotId, effort: "ok" }, THURSDAY)).toMatchObject({
      ok: false,
      code: "not_today",
    });
    const other = await userWithSession();
    expect(await finishSession(other.id, { slotId, effort: "ok" }, TUESDAY)).toMatchObject({
      ok: false,
      code: "not_found",
    });
  });
});

// Story 3.5: what the user did last time per exercise, and the recommended load from the plan.
describe.skipIf(!DATABASE_URL)("previous and recommended load (Story 3.5)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("has no previous value the first time, and the last set with a load from the latest session after that", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    expect(session.previous).toEqual({});

    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);
    await logSet(id, { slotId, exerciseId, setNumber: 2, load: 22.5, reps: 8 }, TUESDAY);
    // The same session never counts as "last time".
    expect((await getLoggingSession(id, slotId, TUESDAY))?.previous).toEqual({});

    const week = await getCurrentWeek(id, THURSDAY);
    const thursday = await getLoggingSession(id, week!.sessions[1].slotId, THURSDAY);
    expect(thursday?.previous[exerciseId]).toEqual({ loadKg: 22.5, reps: 8 });
  });

  it("gives the reps of the last set for a bodyweight exercise", async () => {
    const { id, slotId, session } = await userWithSession(HOME, MONDAY);
    const bodyweight = session.exercises.find((e) => e.bodyweight)!;
    await logSet(
      id,
      { slotId, exerciseId: bodyweight.exerciseId, setNumber: 1, load: null, reps: 12 },
      MONDAY,
    );
    await logSet(
      id,
      { slotId, exerciseId: bodyweight.exerciseId, setNumber: 2, load: null, reps: 11 },
      MONDAY,
    );
    const week = await getCurrentWeek(id, WEDNESDAY_HOME);
    const wednesday = await getLoggingSession(id, week!.sessions[1].slotId, WEDNESDAY_HOME);
    expect(wednesday?.previous[bodyweight.exerciseId]).toEqual({ loadKg: null, reps: 11 });
  });

  it("has no recommended load in a first week, before anything is logged (R6)", async () => {
    const { session } = await userWithSession();
    // A first week has no planned load yet (R6: until a load is logged).
    expect(session.session.exercises.every((e) => e.load === null)).toBe(true);
  });
});

// Story 3.6: what the finished-session popup says about the session (FR17).
describe.skipIf(!DATABASE_URL)("the finished-session summary (Story 3.6)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("sums up a finished strength session, and is null before it is finished", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);
    await logSet(id, { slotId, exerciseId, setNumber: 2, load: 20, reps: 0 }, TUESDAY);
    expect(await getFinishedSummary(id, slotId, TUESDAY)).toBeNull();

    await finishSession(id, { slotId, effort: "ok" }, TUESDAY);
    expect(await getFinishedSummary(id, slotId, TUESDAY)).toEqual({
      kind: "strength",
      summary: `${session.exercises.length} øvelser · 1 sett · Delvis fullført`,
      message: "Bra jobba! Du er i gang.",
    });
  });

  it("is null for another day's session and for one finished at midnight (code review Epic 3)", async () => {
    const { id, slotId, session } = await userWithSession();
    // Thursday's session, read on Tuesday: not finished, so no popup.
    const thursday = (await getCurrentWeek(id, TUESDAY))!.sessions[1].slotId;
    expect(await getFinishedSummary(id, thursday, TUESDAY)).toBeNull();

    // Tuesday's session left open is finished at midnight (FR7), but never gets the popup.
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);
    const wednesday = new Date("2026-11-25T10:00:00Z");
    expect((await getLoggingSession(id, slotId, wednesday))?.status).toBe("finished");
    expect(await getFinishedSummary(id, slotId, wednesday)).toBeNull();
  });

  it("compares with the previous session of the exercise", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);
    await finishSession(id, { slotId, effort: "ok" }, TUESDAY);
    const week = await getCurrentWeek(id, THURSDAY);
    const thursday = week!.sessions[1].slotId;
    await logSet(
      id,
      { slotId: thursday, exerciseId, setNumber: 1, load: 22.5, reps: 10 },
      THURSDAY,
    );
    await finishSession(id, { slotId: thursday, effort: "ok" }, THURSDAY);

    const summary = await getFinishedSummary(id, thursday, THURSDAY);
    const name = session.exercises[0].name;
    const lower = name.charAt(0).toLocaleLowerCase("nb") + name.slice(1);
    expect(summary?.message).toBe(`Du løftet 2,5 kg mer i ${lower} enn sist. Sterk økt!`);
  });

  it("sums up a run with distance, time and pace", async () => {
    const id = randomUUID();
    await getDb()
      .insert(user)
      .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
    await saveProfile(id, {
      focus: "running",
      experience: "beginner",
      goal: "10k",
      longestRunKm: 3,
      sessionsPerWeek: 3,
    });
    const week = await getCurrentWeek(id, MONDAY);
    const slotId = week!.sessions[0].slotId;
    await saveRun(id, { slotId, distance: "5,2", duration: "31:05" }, MONDAY);
    await finishSession(id, { slotId, effort: "ok" }, MONDAY);
    expect(await getFinishedSummary(id, slotId, MONDAY)).toEqual({
      kind: "run",
      summary: "5,2 km · 31:05 · 5:59 min/km",
      message: "Bra jobba! Du er i gang.",
    });
  });

  it("compares a run with the previous run of the same type, not another type", async () => {
    const id = randomUUID();
    await getDb()
      .insert(user)
      .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
    await saveProfile(id, {
      focus: "running",
      experience: "beginner",
      goal: "10k",
      longestRunKm: 3,
      sessionsPerWeek: 3,
    });
    // Week 1: easy short run on Monday (2 km), then the fast short run on Wednesday (3 km).
    const [monday, wednesday] = (await getCurrentWeek(id, MONDAY))!.sessions;
    const at = (date: string) => new Date(`${date}T10:00:00Z`);
    for (const [session, distance] of [
      [monday, "2,0"],
      [wednesday, "3,0"],
    ] as const) {
      await saveRun(id, { slotId: session.slotId, distance, duration: "15:00" }, at(session.date));
      await finishSession(id, { slotId: session.slotId, effort: "ok" }, at(session.date));
    }

    // Next Monday's easy short run is compared with last Monday's 2 km, not Wednesday's 3 km.
    const next = (await getCurrentWeek(id, at("2026-11-30")))!.sessions[0];
    expect(next.nameKey).toBe("easy_short");
    await saveRun(id, { slotId: next.slotId, distance: "2,5", duration: "15:00" }, at(next.date));
    await finishSession(id, { slotId: next.slotId, effort: "ok" }, at(next.date));
    expect((await getFinishedSummary(id, next.slotId, at(next.date)))?.message).toBe(
      "Du løp 0,5 km lenger enn sist. Sterk økt!",
    );
  });
});

// Story 3.7: the training history lists finished sessions only, newest first, and only the user's.
describe.skipIf(!DATABASE_URL)("the training history (Story 3.7)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("lists finished sessions newest first, with status and effort, and leaves out one in progress", async () => {
    const { id, slotId, session } = await userWithSession();
    const exerciseId = session.exercises[0].exerciseId;
    await logSet(id, { slotId, exerciseId, setNumber: 1, load: 20, reps: 10 }, TUESDAY);
    await finishSession(id, { slotId, effort: "hard", note: "Tung dag" }, TUESDAY);
    const week = await getCurrentWeek(id, THURSDAY);
    const thursday = week!.sessions[1].slotId;
    await logSet(id, { slotId: thursday, exerciseId, setNumber: 1, load: 22.5, reps: 8 }, THURSDAY);

    // Thursday is still in progress on Thursday: not in the history yet.
    expect((await getHistory(id, "2026-11-26")).map((e) => e.slotId)).toEqual([slotId]);
    // On Friday the open Thursday session counts as finished at midnight, without effort.
    const history = await getHistory(id, "2026-11-27");
    expect(history.map((e) => [e.slotId, e.date, e.status, e.effort])).toEqual([
      [thursday, "2026-11-26", "partly_completed", null],
      [slotId, "2026-11-24", "partly_completed", "hard"],
    ]);
  });

  it("shows the detail read-only, with sets per exercise and the note", async () => {
    const { id, slotId, session } = await userWithSession();
    const [first, second] = session.exercises;
    await logSet(
      id,
      { slotId, exerciseId: first.exerciseId, setNumber: 1, load: 20, reps: 10 },
      TUESDAY,
    );
    await logSet(
      id,
      { slotId, exerciseId: first.exerciseId, setNumber: 2, load: 22.5, reps: 0 },
      TUESDAY,
    );
    await finishSession(id, { slotId, effort: "ok", note: "Bra økt" }, TUESDAY);

    const detail = await getHistoryDetail(id, slotId, "2026-11-24");
    expect(detail).toMatchObject({
      effort: "ok",
      note: "Bra økt",
      run: null,
      nameKey: "full_body",
    });
    expect(detail?.exercises.find((e) => e.exerciseId === first.exerciseId)?.sets).toEqual([
      { setNumber: 1, loadKg: 20, reps: 10 },
      { setNumber: 2, loadKg: 22.5, reps: 0 },
    ]);
    expect(detail?.exercises.find((e) => e.exerciseId === second.exerciseId)?.sets).toEqual([]);
  });

  it("shows a run's distance and time", async () => {
    const id = randomUUID();
    await getDb()
      .insert(user)
      .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
    await saveProfile(id, {
      focus: "running",
      experience: "beginner",
      goal: "10k",
      longestRunKm: 3,
      sessionsPerWeek: 3,
    });
    const week = await getCurrentWeek(id, MONDAY);
    const slotId = week!.sessions[0].slotId;
    await saveRun(id, { slotId, distance: "5,2", duration: "31:05" }, MONDAY);
    await finishSession(id, { slotId, effort: "easy" }, MONDAY);
    expect(await getHistoryDetail(id, slotId, "2026-11-23")).toMatchObject({
      kind: "run",
      status: "completed",
      effort: "easy",
      run: { distanceKm: 5.2, durationSeconds: 1865 },
    });
  });

  it("never shows another user's sessions, an unfinished one or a path that is not an id", async () => {
    const { id, slotId } = await userWithSession();
    await finishSession(id, { slotId, effort: "ok" }, TUESDAY);
    const other = await userWithSession();
    expect(await getHistory(other.id, "2026-11-24")).toEqual([]);
    expect(await getHistoryDetail(other.id, slotId, "2026-11-24")).toBeNull();
    expect(await getHistoryDetail(other.id, other.slotId, "2026-11-24")).toBeNull();
    expect(await getHistoryDetail(id, "not-a-uuid", "2026-11-24")).toBeNull();
  });
});
