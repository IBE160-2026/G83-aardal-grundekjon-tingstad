import { randomUUID } from "node:crypto";

import { eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { getActiveSlotId, getLoggingSession, getRunSession } from "@/features/logging/api";
import { logSet, removeSet } from "@/features/logging/log";
import { saveRun } from "@/features/logging/run";
import { getCurrentWeek } from "@/features/plan/api";
import { saveProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { runLog, sessionLog, setLog, user } from "@/shared/db/schema";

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
