import { randomUUID } from "node:crypto";

import { and, asc, eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import {
  chooseRenewal,
  ensureCurrentWeek,
  getCurrentWeek,
  getSession,
  isHintDismissed,
  isRunningGoalReached,
  previewReplan,
  previousPace,
  recordFinishedSession,
  replanFromToday,
  WELCOME_HINT,
} from "@/features/plan/api";
import { applyChanges, previewChanges } from "@/features/plan/changes";
import { finishSession } from "@/features/logging/finish";
import { logSet } from "@/features/logging/log";
import { saveRun } from "@/features/logging/run";
import { dismissHint } from "@/features/plan/hints";
import { renewalAnswerSchema } from "@/features/plan/renewal";
import { saveProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import {
  planVersion,
  planWeek,
  program,
  sessionSlot,
  user,
  userHint,
  versionSession,
} from "@/shared/db/schema";
import { generateRenewedWeek } from "@/shared/engine/plan";

// The engine runs as it is; the spy only records what «Ja, nytt program» gives it (R13).
vi.mock("@/shared/engine/plan", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/engine/plan")>();
  return { ...actual, generateRenewedWeek: vi.fn(actual.generateRenewedWeek) };
});

// Story 2.3: the plan tables and `ensureCurrentWeek` / `getCurrentWeek` / `getSession` (AD-7,
// AD-8, NFR9). Runs against the compose Postgres (`docker compose up -d db && npm run
// db:migrate`); skipped without DATABASE_URL, but never skipped in CI.
const DATABASE_URL = process.env.DATABASE_URL;
if (process.env.CI && !DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set in CI: the integration tests may not be skipped there.",
  );
}

const DOMAIN = `plan-${randomUUID().slice(0, 8)}.flexpt.test`;

// Monday and Wednesday of the week of 23 November 2026.
const MONDAY = new Date("2026-11-23T10:00:00Z");
const WEDNESDAY = new Date("2026-11-25T10:00:00Z");

const PROFILE_A = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 2,
  equipment: "gym",
} as const;
const PROFILE_C = {
  focus: "running",
  experience: "beginner",
  goal: "10k",
  longestRunKm: 3,
  sessionsPerWeek: 3,
} as const;

async function newUser(profile?: Parameters<typeof saveProfile>[1]): Promise<string> {
  const id = randomUUID();
  await getDb()
    .insert(user)
    .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
  if (profile) await saveProfile(id, profile);
  return id;
}

async function counts(userId: string) {
  const db = getDb();
  const count = async (
    table:
      | typeof program
      | typeof planWeek
      | typeof planVersion
      | typeof sessionSlot
      | typeof versionSession,
  ) => (await db.select().from(table).where(eq(table.userId, userId))).length;
  return {
    program: await count(program),
    planWeek: await count(planWeek),
    planVersion: await count(planVersion),
    sessionSlot: await count(sessionSlot),
    versionSession: await count(versionSession),
  };
}

describe.skipIf(!DATABASE_URL)("the plan week (Story 2.3)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("creates the program and version 1 of the week for a user with a profile", async () => {
    const id = await newUser(PROFILE_A);

    expect(await ensureCurrentWeek(id, MONDAY)).toBe(true);

    expect(await counts(id)).toEqual({
      program: 1,
      planWeek: 1,
      planVersion: 1,
      sessionSlot: 2,
      versionSession: 2,
    });
    const week = await getCurrentWeek(id, MONDAY);
    expect(week?.weekStart).toBe("2026-11-23");
    expect(week?.programStart).toBe("2026-11-23");
    expect(week?.sessions.map((s) => [s.date, s.nameKey])).toEqual([
      ["2026-11-24", "full_body"],
      ["2026-11-26", "full_body"],
    ]);
  });

  it("does nothing the second time: same slots, no new rows", async () => {
    const id = await newUser(PROFILE_A);
    const first = await getCurrentWeek(id, MONDAY);
    const second = await getCurrentWeek(id, new Date("2026-11-26T08:00:00Z"));

    expect(second?.sessions.map((s) => s.slotId)).toEqual(first?.sessions.map((s) => s.slotId));
    expect(await counts(id)).toMatchObject({ program: 1, planWeek: 1, planVersion: 1 });
  });

  it("creates one program, one week and one version for simultaneous first visits (NFR9)", async () => {
    const id = await newUser(PROFILE_A);

    const results = await Promise.all(
      Array.from({ length: 6 }, () => ensureCurrentWeek(id, MONDAY)),
    );

    expect(results).toEqual(Array(6).fill(true));
    expect(await counts(id)).toEqual({
      program: 1,
      planWeek: 1,
      planVersion: 1,
      sessionSlot: 2,
      versionSession: 2,
    });
  });

  it("plans only the days from the program start onward when it starts mid-week", async () => {
    // Three sessions are Mon, Wed, Sat; starting on Wednesday leaves Wed and Sat.
    const id = await newUser({ ...PROFILE_A, sessionsPerWeek: 3 });

    const week = await getCurrentWeek(id, WEDNESDAY);

    expect(week?.programStart).toBe("2026-11-25");
    expect(week?.sessions.map((s) => s.date)).toEqual(["2026-11-25", "2026-11-28"]);
  });

  it("stores a run's distance and the fast short run's fixed distance on the program", async () => {
    const id = await newUser(PROFILE_C);

    const week = await getCurrentWeek(id, MONDAY);

    expect(week?.sessions.map((s) => [s.nameKey, s.distanceKm])).toEqual([
      ["easy_short", 2],
      ["fast_short", 2],
      ["long", 3],
    ]);
    const [row] = await getDb().select().from(program).where(eq(program.userId, id));
    expect(row.fastShortRunKm).toBe(2);
  });

  it("creates nothing for a user without a profile", async () => {
    const id = await newUser();

    expect(await ensureCurrentWeek(id, MONDAY)).toBe(false);
    expect(await getCurrentWeek(id, MONDAY)).toBeNull();
    expect(await counts(id)).toEqual({
      program: 0,
      planWeek: 0,
      planVersion: 0,
      sessionSlot: 0,
      versionSession: 0,
    });
  });

  it("lets a user open their own session, with exercises, sets and reps but no load", async () => {
    const id = await newUser(PROFILE_A);
    const week = await getCurrentWeek(id, MONDAY);

    const detail = await getSession(id, week!.sessions[0].slotId);

    expect(detail?.nameKey).toBe("full_body");
    expect(detail?.exercises).toHaveLength(4);
    for (const exercise of detail!.exercises) {
      expect(exercise.name).not.toBe("");
      expect([exercise.sets, exercise.reps]).toEqual([3, 10]);
    }
    // No load before the user has logged one (R6): the recommended load (Story 3.5) is null.
    expect(detail!.exercises.every((e) => e.load === null)).toBe(true);
  });

  it("does not show a session to another user, or to a path that is not an id", async () => {
    const owner = await newUser(PROFILE_A);
    const other = await newUser(PROFILE_A);
    const week = await getCurrentWeek(owner, MONDAY);
    const slotId = week!.sessions[0].slotId;

    expect(await getSession(other, slotId)).toBeNull();
    expect(await getSession(owner, randomUUID())).toBeNull();
    expect(await getSession(owner, "not-a-uuid")).toBeNull();
  });

  it("keeps a user's weeks apart", async () => {
    const a = await newUser(PROFILE_A);
    const c = await newUser(PROFILE_C);
    const [weekA, weekC] = await Promise.all([
      getCurrentWeek(a, MONDAY),
      getCurrentWeek(c, MONDAY),
    ]);

    expect(weekA?.focus).toBe("strength");
    expect(weekC?.focus).toBe("running");
    const slotsOfA = new Set(weekA?.sessions.map((s) => s.slotId));
    expect(weekC?.sessions.some((s) => slotsOfA.has(s.slotId))).toBe(false);
  });

  it("allows only one current program per user and one plan week per program and Monday", async () => {
    const id = await newUser(PROFILE_A);
    await getCurrentWeek(id, MONDAY);
    const [current] = await getDb().select().from(program).where(eq(program.userId, id));

    await expect(
      getDb().insert(program).values({ userId: id, focus: "strength", startedOn: "2026-11-30" }),
    ).rejects.toThrow();
    await expect(
      getDb()
        .insert(planWeek)
        .values({ userId: id, programId: current.id, weekStart: "2026-11-23" }),
    ).rejects.toThrow();
  });

  it("remembers a closed hint per user, and closing twice has no extra effect", async () => {
    const id = await newUser(PROFILE_A);
    const other = await newUser(PROFILE_A);
    expect(await isHintDismissed(id, WELCOME_HINT)).toBe(false);

    await dismissHint(id, WELCOME_HINT);
    await dismissHint(id, WELCOME_HINT);

    expect(await isHintDismissed(id, WELCOME_HINT)).toBe(true);
    expect(await isHintDismissed(other, WELCOME_HINT)).toBe(false);
    expect(await getDb().select().from(userHint).where(eq(userHint.userId, id))).toHaveLength(1);
  });
});

// Story 2.5: a later week is created on the first visit in it, from the latest earlier week, and
// skipped weeks are never filled in (FR4, AD-7). The dates are injected, as the page does.
describe.skipIf(!DATABASE_URL)("a new week (Story 2.5)", () => {
  // The program starts Monday 23 November 2026.
  const NEXT_MONDAY = new Date("2026-11-30T06:00:00Z");
  const NEXT_THURSDAY = new Date("2026-12-03T18:00:00Z");
  const FOUR_WEEKS_ON = new Date("2026-12-16T10:00:00Z");

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  async function weekStarts(userId: string): Promise<string[]> {
    const rows = await getDb()
      .select({ weekStart: planWeek.weekStart })
      .from(planWeek)
      .where(eq(planWeek.userId, userId))
      .orderBy(asc(planWeek.weekStart));
    return rows.map((r) => r.weekStart);
  }

  it("creates next week on a normal Monday, with every day and the first week's content", async () => {
    const id = await newUser(PROFILE_A);
    const first = await getCurrentWeek(id, MONDAY);

    const second = await getCurrentWeek(id, NEXT_MONDAY);

    expect(second?.weekStart).toBe("2026-11-30");
    expect(second?.isNewWeek).toBe(true);
    expect(first?.isNewWeek).toBe(false);
    expect(second?.sessions.map((s) => [s.date, s.nameKey])).toEqual([
      ["2026-12-01", "full_body"],
      ["2026-12-03", "full_body"],
    ]);
    // New slots for the new week; the first week's slots stay as they were.
    const firstIds = first?.sessions.map((s) => s.slotId) ?? [];
    expect(second?.sessions.some((s) => firstIds.includes(s.slotId))).toBe(false);
    expect(await weekStarts(id)).toEqual(["2026-11-23", "2026-11-30"]);
    expect(await counts(id)).toEqual({
      program: 1,
      planWeek: 2,
      planVersion: 2,
      sessionSlot: 4,
      versionSession: 4,
    });

    const [a, b] = await Promise.all(
      [first, second].map((week) => getSession(id, week?.sessions[0].slotId ?? "")),
    );
    expect(b?.exercises).toEqual(a?.exercises);
  });

  it("creates the whole week on a first visit on Thursday, the days before today included", async () => {
    const id = await newUser({ ...PROFILE_A, sessionsPerWeek: 3 });
    await getCurrentWeek(id, MONDAY);

    const week = await getCurrentWeek(id, NEXT_THURSDAY);

    expect(week?.weekStart).toBe("2026-11-30");
    expect(week?.today).toBe("2026-12-03");
    expect(week?.sessions.map((s) => s.date)).toEqual(["2026-11-30", "2026-12-02", "2026-12-05"]);
  });

  it("creates only today's week after a gap of three weeks, built from the latest week", async () => {
    const id = await newUser(PROFILE_C);
    await getCurrentWeek(id, MONDAY);

    const week = await getCurrentWeek(id, FOUR_WEEKS_ON);

    expect(week?.weekStart).toBe("2026-12-14");
    expect(await weekStarts(id)).toEqual(["2026-11-23", "2026-12-14"]);
    expect(week?.sessions.map((s) => [s.date, s.nameKey, s.distanceKm])).toEqual([
      ["2026-12-14", "easy_short", 2],
      ["2026-12-16", "fast_short", 2],
      ["2026-12-19", "long", 3],
    ]);
  });

  it("gives a partial first week's missing session types their starting values", async () => {
    const id = await newUser(PROFILE_C);
    // Started on Saturday: the first week has only the long run.
    const first = await getCurrentWeek(id, new Date("2026-11-28T10:00:00Z"));
    expect(first?.sessions.map((s) => s.nameKey)).toEqual(["long"]);

    const week = await getCurrentWeek(id, NEXT_MONDAY);

    expect(week?.sessions.map((s) => [s.nameKey, s.distanceKm])).toEqual([
      ["easy_short", 2],
      ["fast_short", 2],
      ["long", 3],
    ]);
  });

  it("creates the new week once for repeat and simultaneous visits (NFR9)", async () => {
    const id = await newUser(PROFILE_A);
    await getCurrentWeek(id, MONDAY);

    const results = await Promise.all(
      Array.from({ length: 6 }, () => ensureCurrentWeek(id, NEXT_MONDAY)),
    );
    const once = await getCurrentWeek(id, NEXT_MONDAY);
    const again = await getCurrentWeek(id, NEXT_THURSDAY);

    expect(results).toEqual(Array(6).fill(true));
    expect(again?.sessions.map((s) => s.slotId)).toEqual(once?.sessions.map((s) => s.slotId));
    expect(await counts(id)).toMatchObject({ planWeek: 2, planVersion: 2, sessionSlot: 4 });
    const versions = await getDb()
      .select()
      .from(planVersion)
      .innerJoin(planWeek, eq(planWeek.id, planVersion.planWeekId))
      .where(and(eq(planVersion.userId, id), eq(planWeek.weekStart, "2026-11-30")));
    expect(versions.map((v) => v.plan_version.version)).toEqual([1]);
  });
});

// Story 2.6: a confirmed profile change replans the week from today (AD-7, AD-8, R13).
describe.skipIf(!DATABASE_URL)("replanning after a profile change (Story 2.6)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  const THREE = { ...PROFILE_A, sessionsPerWeek: 3 } as const;
  const AT_HOME = { ...THREE, equipment: "home" } as const;

  async function currentPrograms(userId: string) {
    return getDb()
      .select()
      .from(program)
      .where(eq(program.userId, userId))
      .orderBy(asc(program.startedOn));
  }

  it("previews the changed days and makes version 2 from today, keeping past slots", async () => {
    const id = await newUser(THREE);
    const first = await getCurrentWeek(id, MONDAY);
    // Read version 1's content now: after the change the same slots show version 2.
    const [oldMonday, oldWednesday] = await Promise.all(
      (first?.sessions ?? []).slice(0, 2).map((s) => getSession(id, s.slotId)),
    );

    const preview = await previewReplan(id, THREE, AT_HOME, WEDNESDAY);
    expect(preview?.lines.length).toBeGreaterThan(0);
    expect(preview?.lines.every((l) => l.startsWith("Onsdag") || l.startsWith("Lørdag"))).toBe(
      true,
    );

    const result = await replanFromToday(id, {
      before: THREE,
      after: AT_HOME,
      base: preview?.base ?? "",
      now: WEDNESDAY,
    });
    await saveProfile(id, AT_HOME);

    expect(result).toBe("changed");
    const week = await getCurrentWeek(id, WEDNESDAY);
    // Same slots: Monday is kept, Wednesday and Saturday get new content in version 2.
    expect(week?.sessions.map((s) => s.slotId)).toEqual(first?.sessions.map((s) => s.slotId));
    const [monday, wednesday] = await Promise.all(
      (week?.sessions ?? []).slice(0, 2).map((s) => getSession(id, s.slotId)),
    );
    expect(monday?.exercises).toEqual(oldMonday?.exercises);
    expect(wednesday?.exercises).not.toEqual(oldWednesday?.exercises);
    expect(await counts(id)).toMatchObject({ planWeek: 1, planVersion: 2, sessionSlot: 3 });
  });

  it("leaves a session logged today as it is when the profile changes (AD-8)", async () => {
    const id = await newUser(THREE);
    const first = await getCurrentWeek(id, MONDAY);
    const [, wednesdaySlot, saturdaySlot] = first?.sessions ?? [];
    const oldWednesday = await getSession(id, wednesdaySlot.slotId);
    const oldSaturday = await getSession(id, saturdaySlot.slotId);
    // The user starts Wednesday's session: one set is logged.
    const logged = await logSet(
      id,
      {
        slotId: wednesdaySlot.slotId,
        exerciseId: oldWednesday!.exercises[0].exerciseId,
        setNumber: 1,
        load: "20",
        reps: "10",
      },
      WEDNESDAY,
    );
    expect(logged.ok).toBe(true);

    const preview = await previewReplan(id, THREE, AT_HOME, WEDNESDAY);
    // Only Saturday changes: Wednesday is logged and stays.
    expect(preview?.lines.length).toBeGreaterThan(0);
    expect(preview?.lines.every((l) => l.startsWith("Lørdag"))).toBe(true);

    const result = await replanFromToday(id, {
      before: THREE,
      after: AT_HOME,
      base: preview?.base ?? "",
      now: WEDNESDAY,
    });

    expect(result).toBe("changed");
    const week = await getCurrentWeek(id, WEDNESDAY);
    expect(week?.sessions.map((s) => s.slotId)).toEqual(first?.sessions.map((s) => s.slotId));
    expect((await getSession(id, wednesdaySlot.slotId))?.exercises).toEqual(
      oldWednesday?.exercises,
    );
    expect((await getSession(id, saturdaySlot.slotId))?.exercises).not.toEqual(
      oldSaturday?.exercises,
    );
  });

  it("makes one change for a double submit: the second is stale", async () => {
    const id = await newUser(THREE);
    await getCurrentWeek(id, MONDAY);
    const preview = await previewReplan(id, THREE, AT_HOME, WEDNESDAY);
    const change = { before: THREE, after: AT_HOME, base: preview?.base ?? "", now: WEDNESDAY };

    const results = await Promise.all([replanFromToday(id, change), replanFromToday(id, change)]);

    expect([...results].sort()).toEqual(["changed", "stale"]);
    expect(await counts(id)).toMatchObject({ planVersion: 2 });
  });

  it("keeps this week when only the session count changes, and says it applies next week", async () => {
    const id = await newUser(THREE);
    await getCurrentWeek(id, MONDAY);
    const four = { ...THREE, sessionsPerWeek: 4 } as const;

    const preview = await previewReplan(id, THREE, four, WEDNESDAY);
    const result = await replanFromToday(id, {
      before: THREE,
      after: four,
      base: preview?.base ?? "",
      now: WEDNESDAY,
    });

    expect(preview?.lines).toEqual([
      "Ingen endringer i planen denne uka.",
      "Nytt antall økter gjelder fra neste uke.",
    ]);
    expect(result).toBe("unchanged");
    expect(await counts(id)).toMatchObject({ planVersion: 1 });
  });

  it("starts a new program from today for a new focus, with a first week from today", async () => {
    const id = await newUser(THREE);
    await getCurrentWeek(id, MONDAY);

    const preview = await previewReplan(id, THREE, PROFILE_C, WEDNESDAY);
    // Only days from today change: Monday is the old program's history.
    expect(preview?.lines.length).toBeGreaterThan(0);
    expect(preview?.lines.every((l) => /^(Onsdag|Torsdag|Fredag|Lørdag|Søndag):/.test(l))).toBe(
      true,
    );
    const result = await replanFromToday(id, {
      before: THREE,
      after: PROFILE_C,
      base: preview?.base ?? "",
      now: WEDNESDAY,
    });
    await saveProfile(id, PROFILE_C);

    expect(result).toBe("changed");
    const programs = await currentPrograms(id);
    expect(programs.map((p) => [p.focus, p.isCurrent, p.startedOn])).toEqual([
      ["strength", false, "2026-11-23"],
      ["running", true, "2026-11-25"],
    ]);
    const week = await getCurrentWeek(id, WEDNESDAY);
    expect(week?.programStart).toBe("2026-11-25");
    expect(week?.isNewWeek).toBe(false);
    expect(week?.sessions.map((s) => [s.date, s.nameKey])).toEqual([
      ["2026-11-25", "fast_short"],
      ["2026-11-28", "long"],
    ]);
  });

  it("starts a new program for a new running goal, and keeps it for a new longest run", async () => {
    const id = await newUser(PROFILE_C);
    await getCurrentWeek(id, MONDAY);
    const longer = { ...PROFILE_C, longestRunKm: 6 } as const;

    let preview = await previewReplan(id, PROFILE_C, longer, WEDNESDAY);
    expect(
      await replanFromToday(id, {
        before: PROFILE_C,
        after: longer,
        base: preview?.base ?? "",
        now: WEDNESDAY,
      }),
    ).toBe("changed");
    expect(await currentPrograms(id)).toHaveLength(1);

    const halfMarathon = { ...longer, goal: "half_marathon" } as const;
    preview = await previewReplan(id, longer, halfMarathon, WEDNESDAY);
    expect(
      await replanFromToday(id, {
        before: longer,
        after: halfMarathon,
        base: preview?.base ?? "",
        now: WEDNESDAY,
      }),
    ).toBe("changed");
    expect((await currentPrograms(id)).map((p) => p.isCurrent)).toEqual([false, true]);
  });

  it("rejects a change built on an old version", async () => {
    const id = await newUser(THREE);
    await getCurrentWeek(id, MONDAY);

    const result = await replanFromToday(id, {
      before: THREE,
      after: AT_HOME,
      base: "not-a-version",
      now: WEDNESDAY,
    });

    expect(result).toBe("stale");
    expect(await counts(id)).toMatchObject({ planVersion: 1 });
  });
});

// Story 2.7: the week-9 question of a strength program (R13, R14, AD-7). The program starts
// Monday 23 November 2026, so week 8 starts 11 January, week 9 on 18 January and week 10 on
// 25 January 2027.
describe.skipIf(!DATABASE_URL)("the 8-week strength program (Story 2.7)", () => {
  const WEEK_8 = new Date("2027-01-12T10:00:00Z");
  const WEEK_9_MONDAY = new Date("2027-01-18T10:00:00Z");
  const WEEK_9_WEDNESDAY = new Date("2027-01-20T10:00:00Z");
  const WEEK_10 = new Date("2027-01-26T10:00:00Z");

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  async function strengthUser(): Promise<string> {
    const id = await newUser(PROFILE_A);
    await getCurrentWeek(id, MONDAY);
    return id;
  }
  const programs = (userId: string) =>
    getDb()
      .select()
      .from(program)
      .where(eq(program.userId, userId))
      .orderBy(asc(program.createdAt));

  it("shows the card only in week 9 of a strength program, in place of the banner", async () => {
    const id = await strengthUser();
    expect(await getCurrentWeek(id, WEEK_8)).toMatchObject({ programCard: false, isNewWeek: true });
    expect(await getCurrentWeek(id, WEEK_9_MONDAY)).toMatchObject({
      programCard: true,
      isNewWeek: false,
    });

    const later = await strengthUser();
    expect(await getCurrentWeek(later, WEEK_10)).toMatchObject({
      programCard: false,
      isNewWeek: true,
    });
  });

  it("never shows the card for running (R14)", async () => {
    const id = await newUser(PROFILE_C);
    await getCurrentWeek(id, MONDAY);
    expect(await getCurrentWeek(id, WEEK_9_MONDAY)).toMatchObject({
      programCard: false,
      isNewWeek: true,
    });
    expect(await chooseRenewal(id, "new", WEEK_9_MONDAY)).toBe(false);
    expect(await programs(id)).toHaveLength(1);
  });

  it("«Fortsett med dette» stores continue once, keeps the week and hides the card", async () => {
    const id = await strengthUser();
    const before = await getCurrentWeek(id, WEEK_9_MONDAY);

    expect(await chooseRenewal(id, "continue", WEEK_9_MONDAY)).toBe(true);
    expect(await chooseRenewal(id, "new", WEEK_9_MONDAY)).toBe(false);

    const after = await getCurrentWeek(id, WEEK_9_MONDAY);
    expect(after).toMatchObject({ programCard: false, isNewWeek: false });
    expect(after?.sessions.map((s) => s.slotId)).toEqual(before?.sessions.map((s) => s.slotId));
    expect((await programs(id)).map((p) => [p.isCurrent, p.renewalAnswer])).toEqual([
      [true, "continue"],
    ]);
  });

  it("«Ja, nytt program» on Wednesday starts one new program from today with new exercises", async () => {
    const id = await strengthUser();
    const old = await getCurrentWeek(id, WEEK_9_WEDNESDAY);
    const oldExercises = await getSession(id, old?.sessions.at(-1)?.slotId ?? "");

    const results = await Promise.all([
      chooseRenewal(id, "new", WEEK_9_WEDNESDAY),
      chooseRenewal(id, "new", WEEK_9_WEDNESDAY),
    ]);
    expect([...results].sort()).toEqual([false, true]);

    const rows = await programs(id);
    expect(rows.map((p) => [p.isCurrent, p.renewalAnswer, p.startedOn])).toEqual([
      [false, "new", "2026-11-23"],
      [true, null, "2027-01-20"],
    ]);
    const week = await getCurrentWeek(id, WEEK_9_WEDNESDAY);
    expect(week).toMatchObject({
      programStart: "2027-01-20",
      programCard: false,
      isNewWeek: false,
    });
    // Profile A trains Tue and Thu: from Wednesday only Thursday is left.
    expect(week?.sessions.map((s) => [s.date, s.nameKey])).toEqual([["2027-01-21", "full_body"]]);
    const renewed = await getSession(id, week?.sessions[0].slotId ?? "");
    expect(renewed?.exercises.map((e) => e.name)).not.toEqual(
      oldExercises?.exercises.map((e) => e.name),
    );
  });

  it("«Ja, nytt program» gives the engine the latest logged load per exercise (R13)", async () => {
    // Each weighted exercise of the first session is logged at 20 kg, then 22,5 kg, and the
    // session is finished. The engine sets these loads on the exercises it keeps. With today's
    // library a gym program always finds new exercises, so the engine's input is checked here.
    const id = await strengthUser();
    const first = (await getCurrentWeek(id, MONDAY))!.sessions[0];
    const at = new Date(`${first.date}T10:00:00Z`);
    const weighted = (await getSession(id, first.slotId))!.exercises.filter((e) => !e.bodyweight);
    for (const exercise of weighted) {
      for (const [setNumber, load] of [
        [1, 20],
        [2, 22.5],
      ] as const) {
        await logSet(
          id,
          { slotId: first.slotId, exerciseId: exercise.exerciseId, setNumber, load, reps: 8 },
          at,
        );
      }
    }
    expect((await finishSession(id, { slotId: first.slotId, effort: "ok" }, at)).ok).toBe(true);

    vi.mocked(generateRenewedWeek).mockClear();
    expect(await chooseRenewal(id, "new", WEEK_9_MONDAY)).toBe(true);
    const loads = vi.mocked(generateRenewedWeek).mock.calls.at(-1)?.[0].loads ?? [];
    expect([...loads].sort((a, b) => a.exerciseId.localeCompare(b.exerciseId))).toEqual(
      weighted
        .map((e) => ({ exerciseId: e.exerciseId, loadKg: 22.5 }))
        .sort((a, b) => a.exerciseId.localeCompare(b.exerciseId)),
    );

    // Story 2.7b: every new weighted exercise starts without a load, but is guided by the old
    // exercise of its pattern and the load last lifted in it, by name.
    const renewedWeek = (await getCurrentWeek(id, WEEK_9_MONDAY))!;
    const renewed = (await getSession(id, renewedWeek.sessions[0].slotId))!.exercises;
    const oldNames = weighted.map((e) => e.name);
    const newWeighted = renewed.filter((e) => !e.bodyweight);
    expect(newWeighted.length).toBeGreaterThan(0);
    for (const e of newWeighted) {
      expect(e.load).toBeNull();
      expect(e.guide?.loadKg).toBe(22.5);
      expect(oldNames).toContain(e.guide?.name);
    }
    expect(renewed.find((e) => e.exerciseId === "Leg_Press")?.guide).toEqual({
      name: "Knebøy med stang",
      loadKg: 22.5,
    });
  });

  it("stores nothing outside week 9, and accepts only new or continue", async () => {
    const id = await strengthUser();
    expect(await chooseRenewal(id, "new", WEEK_8)).toBe(false);
    expect(await chooseRenewal(id, "continue", WEEK_10)).toBe(false);
    expect((await programs(id)).map((p) => p.renewalAnswer)).toEqual([null]);
    expect(renewalAnswerSchema.safeParse("maybe").success).toBe(false);
    expect(renewalAnswerSchema.safeParse("new").success).toBe(true);
  });
});

// Story 3.3: "running goal reached" is stored once on the current running program (R14, AD-7).
describe.skipIf(!DATABASE_URL)("the running goal (Story 3.3)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  const reachedOn = async (userId: string) =>
    (await getDb().select().from(program).where(eq(program.userId, userId))).map(
      (p) => p.runningGoalReachedOn,
    );

  it("is reached at the goal distance, not below, and only stored the first time", async () => {
    // Profile C's goal is 10 km.
    const id = await newUser(PROFILE_C);
    const week = await getCurrentWeek(id, MONDAY);
    const slotId = week!.sessions[0].slotId;

    expect(
      await recordFinishedSession(
        id,
        { slotId, distanceKm: 9.9, status: "completed" },
        "2026-11-23",
      ),
    ).toBe(false);
    expect(await reachedOn(id)).toEqual([null]);
    expect(await isRunningGoalReached(id)).toBe(false);
    expect(
      await recordFinishedSession(
        id,
        { slotId, distanceKm: 10, status: "completed" },
        "2026-11-23",
      ),
    ).toBe(true);
    expect(
      await recordFinishedSession(
        id,
        { slotId, distanceKm: 12, status: "completed" },
        "2026-11-25",
      ),
    ).toBe(false);
    expect(await reachedOn(id)).toEqual(["2026-11-23"]);
    // The finished-session popup reads it back for the celebration (Story 3.6).
    expect(await isRunningGoalReached(id)).toBe(true);
  });

  it("is reached by a saved run that the midnight rule finished, from the next day (team decision)", async () => {
    // Profile C's goal is 10 km. A 10 km run is saved on Monday, but «Fullfør» is never pressed.
    const id = await newUser(PROFILE_C);
    const week = await getCurrentWeek(id, MONDAY);
    const monday = week!.sessions[0];
    await saveRun(id, { slotId: monday.slotId, distance: "10,0", duration: "62:00" }, MONDAY);

    // Still in progress on Monday: nothing is stored yet.
    await getCurrentWeek(id, new Date("2026-11-23T20:00:00Z"));
    expect(await reachedOn(id)).toEqual([null]);

    // From midnight it counts as finished, and Uke stores the goal on the run's day.
    await getCurrentWeek(id, new Date("2026-11-24T08:00:00Z"));
    expect(await reachedOn(id)).toEqual(["2026-11-23"]);
    expect(await isRunningGoalReached(id)).toBe(true);
  });

  it("is not reached by a saved run below the goal that the midnight rule finished", async () => {
    const id = await newUser(PROFILE_C);
    const week = await getCurrentWeek(id, MONDAY);
    const monday = week!.sessions[0];
    await saveRun(id, { slotId: monday.slotId, distance: "9,9", duration: "62:00" }, MONDAY);
    await getCurrentWeek(id, new Date("2026-11-24T08:00:00Z"));
    expect(await reachedOn(id)).toEqual([null]);
  });

  it("does nothing for a strength user or another user's slot", async () => {
    const lifter = await newUser(PROFILE_A);
    const week = await getCurrentWeek(lifter, MONDAY);
    const slotId = week!.sessions[0].slotId;
    expect(
      await recordFinishedSession(
        lifter,
        { slotId, distanceKm: 50, status: "completed" },
        "2026-11-24",
      ),
    ).toBe(false);
    const runner = await newUser(PROFILE_C);
    await getCurrentWeek(runner, MONDAY);
    expect(
      await recordFinishedSession(
        runner,
        { slotId, distanceKm: 50, status: "completed" },
        "2026-11-24",
      ),
    ).toBe(false);
    expect(await reachedOn(runner)).toEqual([null]);
  });
});

// Story 3.4: the next week is stored with the values that progression gives from the logs (FR14).
describe.skipIf(!DATABASE_URL)("the next week builds on the logs (Story 3.4)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("stores a heavier load for a strength exercise logged completed on Passe", async () => {
    // Profile A from Monday: sessions on Tuesday and Thursday.
    const id = await newUser(PROFILE_A);
    const week = await getCurrentWeek(id, MONDAY);
    const tuesday = week!.sessions[0];
    const at = new Date(`${tuesday.date}T10:00:00Z`);
    const detail = await getSession(id, tuesday.slotId);
    const squat = detail!.exercises[0];
    for (let setNumber = 1; setNumber <= squat.sets; setNumber++) {
      await logSet(
        id,
        {
          slotId: tuesday.slotId,
          exerciseId: squat.exerciseId,
          setNumber,
          load: 20,
          reps: squat.reps,
        },
        at,
      );
    }
    expect((await finishSession(id, { slotId: tuesday.slotId, effort: "ok" }, at)).ok).toBe(true);

    const next = await getCurrentWeek(id, new Date("2026-11-30T10:00:00Z"));
    const nextTuesday = await getSession(id, next!.sessions[0].slotId);
    const progressed = nextTuesday!.exercises.find((e) => e.exerciseId === squat.exerciseId);
    expect(progressed).toBeDefined();
    const [row] = await getDb()
      .select({ exercises: versionSession.exercises })
      .from(versionSession)
      .where(eq(versionSession.sessionSlotId, next!.sessions[0].slotId));
    const stored = row.exercises?.find((e) => e.exerciseId === squat.exerciseId);
    expect(stored?.load).toBe(22);
  });

  it("does not progress a session the coach reduced (R8), even when it was logged on Passe", async () => {
    // Profile A: Tuesday's session is reduced to one set fewer per exercise before it is logged.
    const id = await newUser(PROFILE_A);
    const week = await getCurrentWeek(id, MONDAY);
    const tuesday = week!.sessions[0];
    const at = new Date(`${tuesday.date}T10:00:00Z`);
    const reduce = [{ type: "reduce_session", reason: "energy" }] as const;
    const preview = await previewChanges(id, reduce, at);
    if (!preview?.ok) throw new Error("the reduction should be allowed");
    const applied = await getDb().transaction((tx) =>
      applyChanges(tx, id, { changes: reduce, base: preview.base, lines: preview.lines, now: at }),
    );
    expect(applied.status).toBe("applied");

    const detail = await getSession(id, tuesday.slotId);
    const squat = detail!.exercises[0];
    for (let setNumber = 1; setNumber <= squat.sets; setNumber++) {
      await logSet(
        id,
        {
          slotId: tuesday.slotId,
          exerciseId: squat.exerciseId,
          setNumber,
          load: 20,
          reps: squat.reps,
        },
        at,
      );
    }
    expect((await finishSession(id, { slotId: tuesday.slotId, effort: "ok" }, at)).ok).toBe(true);

    // Every reduced set was done on Passe, but a reduced session is skipped: the load stays 20,
    // where a full session would give 22 (the test above). The full set count comes back.
    const next = await getCurrentWeek(id, new Date("2026-11-30T10:00:00Z"));
    const [row] = await getDb()
      .select({ exercises: versionSession.exercises })
      .from(versionSession)
      .where(eq(versionSession.sessionSlotId, next!.sessions[0].slotId));
    const stored = row.exercises?.find((e) => e.exerciseId === squat.exerciseId);
    expect(stored).toMatchObject({ load: 20, sets: squat.sets + 1 });
  });

  it("stores a longer long run after a completed week of runs", async () => {
    // Profile C from Monday: easy short Monday, fast short Wednesday, long run Saturday.
    const id = await newUser(PROFILE_C);
    const week = await getCurrentWeek(id, MONDAY);
    for (const session of week!.sessions) {
      const at = new Date(`${session.date}T10:00:00Z`);
      const km = String(session.distanceKm).replace(".", ",");
      await saveRun(id, { slotId: session.slotId, distance: km, duration: "20:00" }, at);
      await finishSession(id, { slotId: session.slotId, effort: "ok" }, at);
    }

    const next = await getCurrentWeek(id, new Date("2026-11-30T10:00:00Z"));
    expect(next?.sessions.map((s) => [s.nameKey, s.distanceKm])).toEqual([
      ["easy_short", 2],
      ["fast_short", 2],
      ["long", 3.5],
    ]);
    // The run's own page reads it through getSession, from the same stored plan version.
    expect((await getSession(id, next!.sessions[2].slotId))?.distanceKm).toBe(3.5);
  });
});

// Story 3.5: the previous pace per run type on Uke, and for Løpelogg (FR5).
describe.skipIf(!DATABASE_URL)("previous pace (Story 3.5)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("shows the pace of the previous run of the same type, and nothing the first time", async () => {
    // Profile C from Monday: easy short Monday, fast short Wednesday, long run Saturday.
    const id = await newUser(PROFILE_C);
    const week = await getCurrentWeek(id, MONDAY);
    expect(week?.paces).toEqual({});
    const [monday, wednesday] = week!.sessions;
    const at = (date: string) => new Date(`${date}T10:00:00Z`);

    await saveRun(
      id,
      { slotId: monday.slotId, distance: "2,0", duration: "12:00" },
      at(monday.date),
    );
    await finishSession(id, { slotId: monday.slotId, effort: "ok" }, at(monday.date));
    await saveRun(
      id,
      { slotId: wednesday.slotId, distance: "2,0", duration: "10:30" },
      at(wednesday.date),
    );
    await finishSession(id, { slotId: wednesday.slotId, effort: "ok" }, at(wednesday.date));

    // Next week: each run type shows its own previous pace; the long run was never run.
    const next = await getCurrentWeek(id, new Date("2026-11-30T10:00:00Z"));
    const byType = Object.fromEntries(
      next!.sessions.map((s) => [s.nameKey, next!.paces[s.slotId]]),
    );
    expect(byType).toEqual({ easy_short: "6:00", fast_short: "5:15", long: undefined });

    const fast = next!.sessions.find((s) => s.nameKey === "fast_short")!;
    expect(
      await previousPace(
        id,
        { slotId: fast.slotId, date: fast.date, runType: "fast_short" },
        fast.date,
      ),
    ).toBe("5:15");
  });
});
