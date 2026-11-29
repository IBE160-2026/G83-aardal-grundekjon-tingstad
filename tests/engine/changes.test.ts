import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  applyChanges,
  CHANGE_REASONS,
  planChangeSchema,
  planChangesSchema,
  type ChangeContext,
  type PlanChange,
} from "@/shared/engine/changes";
import { exerciseLibrarySchema } from "@/shared/engine/exercise";
import {
  generateFirstWeek,
  generateNextWeek,
  type EngineProfile,
  type RunningProfile,
  type RunSession,
  type StrengthProfile,
  type StrengthSession,
  type WeekPlan,
} from "@/shared/engine/plan";
import { STARTING_VOLUME } from "@/shared/engine/plan-constants";

// Story 4.2: the closed set of plan changes (AD-10, FR10, FR12, R2, R3, R8, R9, R10, AD-8, NFR6).
// Each change type has a valid case and at least one rule break.

const { exercises } = exerciseLibrarySchema.parse(
  JSON.parse(readFileSync(new URL("../../data/exercises/exercises.json", import.meta.url), "utf8")),
);

// Monday 23 November 2026 … Sunday 29 November.
const MON = "2026-11-23";
const TUE = "2026-11-24";
const WED = "2026-11-25";
const THU = "2026-11-26";
const FRI = "2026-11-27";
const SAT = "2026-11-28";
const SUN = "2026-11-29";

// Appendix B: A trains Tue and Thu (full body); B Mon–Sat five sessions; D runs Mon, Wed, Fri, Sun.
const A: StrengthProfile = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 2,
  equipment: "gym",
};
const B: StrengthProfile = { ...A, experience: "experienced", sessionsPerWeek: 5 };
const D: RunningProfile = {
  focus: "running",
  experience: "experienced",
  goal: "half_marathon",
  longestRunKm: 15,
  sessionsPerWeek: 4,
};

const weekOf = (profile: EngineProfile) =>
  generateFirstWeek({ profile, exercises, programStart: MON, today: MON });

function apply(
  profile: EngineProfile,
  changes: PlanChange[],
  options: Partial<Omit<ChangeContext, "profile">> & { week?: WeekPlan } = {},
) {
  const week = options.week ?? weekOf(profile);
  const result = applyChanges(week, changes, {
    profile,
    exercises: options.exercises ?? exercises,
    today: options.today ?? MON,
    loggedDates: options.loggedDates ?? [],
    excludedDates: options.excludedDates ?? [],
  });
  return { week, result };
}

function ok(result: ReturnType<typeof applyChanges>) {
  if (!result.ok) throw new Error(`expected a valid change, got: ${result.reason}`);
  return result;
}

const dates = (week: WeekPlan) => week.sessions.map((s) => s.date);
const strength = (week: WeekPlan) => week.sessions as StrengthSession[];
const runs = (week: WeekPlan) => week.sessions as RunSession[];

describe("the change schema (AD-10)", () => {
  it("accepts the six change types with words only", () => {
    expect(
      planChangesSchema.parse([
        { type: "exclude_days", days: ["thursday", "friday"] },
        { type: "move_session", from: "tuesday", to: "monday" },
        { type: "drop_session", day: "sunday" },
        { type: "reduce_session", reason: "time" },
        { type: "swap_exercise", exercise: "Beinpress" },
        { type: "swap_to_bodyweight" },
      ]),
    ).toHaveLength(6);
  });

  it.each([
    [{ type: "reduce_session", reason: "time", sets: 2 }],
    [{ type: "drop_session", day: "2026-11-24" }],
    [{ type: "swap_exercise", exerciseId: "barbell-squat" }],
    [{ type: "add_session", day: "monday" }],
  ])("rejects numbers, dates, ids and unknown types: %j", (change) => {
    expect(planChangeSchema.safeParse(change).success).toBe(false);
  });

  it("becomes a JSON schema for the Live provider", () => {
    const schema = z.toJSONSchema(planChangesSchema) as { type: string };
    expect(schema.type).toBe("array");
  });
});

describe("reduce_session (R8)", () => {
  it("gives one set fewer per exercise for today's strength session, or the next one", () => {
    // Monday has no session for profile A, so Tuesday is reduced.
    const { week, result } = apply(A, [{ type: "reduce_session", reason: "time" }]);
    const after = ok(result).week;
    const tuesday = strength(after).find((s) => s.date === TUE)!;
    const before = strength(week).find((s) => s.date === TUE)!;
    expect(tuesday.exercises.map((e) => e.sets)).toEqual(before.exercises.map((e) => e.sets - 1));
    expect(tuesday.exercises.every((e) => e.fullSets === before.exercises[0].sets)).toBe(true);
    // Only that session: Thursday is unchanged.
    expect(strength(after).find((s) => s.date === THU)).toEqual(
      strength(week).find((s) => s.date === THU),
    );
    expect(ok(result).days.map((d) => d.date)).toEqual([TUE]);
  });

  it("makes today's run 25 % shorter", () => {
    const after = ok(apply(D, [{ type: "reduce_session", reason: "energy" }]).result).week;
    const monday = runs(after).find((s) => s.date === MON)!;
    expect(monday.distanceKm).toBe(5.6); // 7.5 km × 0.75 = 5.625
    expect(monday.fullDistanceKm).toBe(7.5);
  });

  it("skips a logged session today and reduces the next one (AD-8)", () => {
    const after = ok(
      apply(D, [{ type: "reduce_session", reason: "energy" }], { loggedDates: [MON] }).result,
    ).week;
    expect(runs(after).find((s) => s.date === MON)!.distanceKm).toBe(7.5);
    expect(runs(after).find((s) => s.date === WED)!.distanceKm).toBe(5.6);
  });

  it("reducing twice is not cumulative: it counts from the full value", () => {
    const once = ok(apply(D, [{ type: "reduce_session", reason: "time" }]).result).week;
    const twice = apply(D, [{ type: "reduce_session", reason: "time" }], { week: once }).result;
    expect(twice).toEqual({ ok: false, reason: CHANGE_REASONS.nothing });
  });

  it("is a rule break when no session is left this week", () => {
    expect(
      apply(D, [{ type: "reduce_session", reason: "time" }], { today: SUN, loggedDates: [SUN] })
        .result,
    ).toEqual({ ok: false, reason: CHANGE_REASONS.noReducible });
  });

  it("is not carried forward: the next week copies the full sets and distance", () => {
    const reducedA = ok(apply(A, [{ type: "reduce_session", reason: "time" }]).result).week;
    const nextA = generateNextWeek({
      previous: reducedA,
      profile: A,
      exercises,
      weekStart: "2026-11-30",
      fastShortRunKm: null,
      logs: [],
    });
    const fullSets = STARTING_VOLUME.beginner.sets;
    expect(strength(nextA).every((s) => s.exercises.every((e) => e.sets === fullSets))).toBe(true);
    expect(JSON.stringify(nextA)).not.toContain("fullSets");

    const reducedD = ok(
      apply(D, [{ type: "reduce_session", reason: "time" }], { today: SUN }).result,
    ).week;
    expect(runs(reducedD).find((s) => s.runType === "long")!.distanceKm).toBe(11.3);
    const nextD = generateNextWeek({
      previous: reducedD,
      profile: D,
      exercises,
      weekStart: "2026-11-30",
      fastShortRunKm: 7.5,
      logs: [],
    });
    expect(runs(nextD).find((s) => s.runType === "long")!.distanceKm).toBe(15);
  });
});

describe("exclude_days (R9, R2, R3, Appendix C)", () => {
  it("away Thursday to Sunday: no sessions Thu–Sun and at most one moved earlier", () => {
    const { week, result } = apply(D, [
      { type: "exclude_days", days: ["thursday", "friday", "saturday", "sunday"] },
    ]);
    const after = ok(result);
    expect(after.week.sessions.every((s) => s.date < THU)).toBe(true);
    const kept = week.sessions.filter((s) => s.date < THU).length;
    expect(after.week.sessions.length - kept).toBeLessThanOrEqual(1);
    expect(after.excludedDates).toEqual([THU, FRI, SAT, SUN]);
  });

  it("tries the long run first and moves it when R3 allows", () => {
    // Profile C-like week with only easy runs around: the long run on Sunday moves to Saturday.
    const after = ok(apply(D, [{ type: "exclude_days", days: ["sunday"] }]).result).week;
    const long = runs(after).find((s) => s.runType === "long");
    expect(long?.date).toBe(SAT);
  });

  it("days before today are ignored, and only past days are a rule break (AD-8)", () => {
    expect(apply(D, [{ type: "exclude_days", days: ["monday"] }], { today: WED }).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.past,
    });
  });

  it("a logged session on an excluded day is a rule break (AD-8)", () => {
    expect(
      apply(D, [{ type: "exclude_days", days: ["wednesday"] }], { today: WED, loggedDates: [WED] })
        .result,
    ).toEqual({ ok: false, reason: CHANGE_REASONS.past });
  });
});

describe("move_session (R2, R3, R10)", () => {
  it("moves a session to a free day from today", () => {
    const after = ok(apply(A, [{ type: "move_session", from: "tuesday", to: "monday" }]).result);
    expect(dates(after.week)).toEqual([MON, THU]);
  });

  it("moving a session to its own day changes nothing", () => {
    expect(apply(A, [{ type: "move_session", from: "tuesday", to: "tuesday" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.nothing,
    });
  });

  it("is a rule break when the same muscles are trained on consecutive days (R3)", () => {
    expect(apply(A, [{ type: "move_session", from: "tuesday", to: "wednesday" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.sameMuscles,
    });
  });

  it("is a rule break when two hard runs end up on consecutive days (R3)", () => {
    // D: the fast run on Wednesday moved to Saturday sits next to the long run on Sunday.
    expect(apply(D, [{ type: "move_session", from: "wednesday", to: "saturday" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.hardRuns,
    });
  });

  it("is a rule break for more than three training days in a row (R2)", () => {
    // B trains Mon, Tue, Thu, Fri, Sat: Mon moved to Wed makes Tue–Sat five days in a row.
    expect(apply(B, [{ type: "move_session", from: "monday", to: "wednesday" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.streak,
    });
  });

  it("is a rule break to a taken day, an excluded day, from a past day or a missing session", () => {
    expect(apply(A, [{ type: "move_session", from: "tuesday", to: "thursday" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.taken("thursday"),
    });
    expect(
      apply(A, [{ type: "move_session", from: "tuesday", to: "saturday" }], {
        excludedDates: [SAT],
      }).result,
    ).toEqual({ ok: false, reason: CHANGE_REASONS.excluded("saturday") });
    expect(
      apply(A, [{ type: "move_session", from: "tuesday", to: "saturday" }], { today: WED }).result,
    ).toEqual({ ok: false, reason: CHANGE_REASONS.past });
    expect(apply(A, [{ type: "move_session", from: "monday", to: "friday" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.noSession("monday"),
    });
  });
});

describe("drop_session (R10)", () => {
  it("only two sessions this week: the long run is kept", () => {
    const after = ok(
      apply(D, [
        { type: "drop_session", day: "monday" },
        { type: "drop_session", day: "friday" },
      ]).result,
    ).week;
    expect(runs(after).map((r) => r.runType)).toEqual(["fast_short", "long"]);
  });

  it("dropping the long run while other runs stay is a rule break", () => {
    expect(apply(D, [{ type: "drop_session", day: "sunday" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.keySession,
    });
  });
});

describe("swap_exercise (R5)", () => {
  it("swaps the exercise for another of the same pattern in every session from today", () => {
    const week = weekOf(B);
    const monday = strength(week).find((s) => s.date === MON)!;
    const target = monday.exercises[0];
    const name = exercises.find((e) => e.id === target.exerciseId)!.nameNo;

    const after = ok(apply(B, [{ type: "swap_exercise", exercise: name }]).result).week;
    const swapped = strength(after).find((s) => s.date === MON)!.exercises[0];
    expect(swapped.exerciseId).not.toBe(target.exerciseId);
    expect(swapped.pattern).toBe(target.pattern);
    expect([swapped.sets, swapped.reps, swapped.load]).toEqual([target.sets, target.reps, null]);
    expect(
      strength(after).some((s) => s.exercises.some((e) => e.exerciseId === target.exerciseId)),
    ).toBe(false);
  });

  it("is a rule break for an unknown exercise, a running plan or no alternative", () => {
    expect(apply(B, [{ type: "swap_exercise", exercise: "Svømming" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.noExercise("Svømming"),
    });
    expect(apply(D, [{ type: "swap_exercise", exercise: "Beinpress" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.strengthOnly,
    });
    // Profile A starts with a squat, which has no fallback pattern: with only that squat in the
    // library there is nothing to swap to.
    const week = weekOf(A);
    const first = (week.sessions[0] as StrengthSession).exercises[0];
    expect(first.pattern).toBe("squat");
    const library = exercises.filter((e) => e.pattern !== "squat" || e.id === first.exerciseId);
    const name = exercises.find((e) => e.id === first.exerciseId)!.nameNo;
    expect(
      apply(A, [{ type: "swap_exercise", exercise: name }], { week, exercises: library }).result,
    ).toEqual({ ok: false, reason: CHANGE_REASONS.noAlternative(name) });
  });
});

describe("swap_to_bodyweight (R5, NFR6)", () => {
  it("swaps every gym exercise from today to a home exercise and keeps the session count", () => {
    const { week, result } = apply(B, [{ type: "swap_to_bodyweight" }]);
    const after = ok(result).week;
    expect(after.sessions).toHaveLength(week.sessions.length);
    const home = new Set(exercises.filter((e) => e.location === "both").map((e) => e.id));
    for (const session of strength(after)) {
      expect(session.exercises.every((e) => home.has(e.exerciseId))).toBe(true);
      const ids = session.exercises.map((e) => e.exerciseId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("leaves logged and past sessions as they are (AD-8)", () => {
    const { week, result } = apply(B, [{ type: "swap_to_bodyweight" }], {
      today: TUE,
      loggedDates: [TUE],
    });
    const after = ok(result).week;
    for (const date of [MON, TUE]) {
      expect(after.sessions.find((s) => s.date === date)).toEqual(
        week.sessions.find((s) => s.date === date),
      );
    }
  });

  it("is a rule break for a running plan", () => {
    expect(apply(D, [{ type: "swap_to_bodyweight" }]).result).toEqual({
      ok: false,
      reason: CHANGE_REASONS.strengthOnly,
    });
  });
});

describe("applyChanges", () => {
  it("an empty list changes nothing and is not a proposal", () => {
    expect(apply(A, []).result).toEqual({ ok: false, reason: CHANGE_REASONS.nothing });
  });

  it("tells where each session came from, so moved and changed sessions keep their slot", () => {
    // D: Mon easy (0), Wed fast (1), Fri easy (2), Sun long (3). Monday is reduced, Friday dropped,
    // and the long run moves from Sunday to Saturday.
    const after = ok(
      apply(D, [
        { type: "reduce_session", reason: "time" },
        { type: "drop_session", day: "friday" },
        { type: "move_session", from: "sunday", to: "saturday" },
      ]).result,
    );
    expect(dates(after.week)).toEqual([MON, WED, SAT]);
    expect(after.origins).toEqual([0, 1, 3]);

    // A session moved off an excluded day keeps where it came from as well.
    const away = ok(apply(D, [{ type: "exclude_days", days: ["sunday"] }]).result);
    expect(away.origins).toEqual([0, 1, 2, 3]);
  });

  it("never modifies the week it is given", () => {
    const week = weekOf(D);
    const copy = structuredClone(week);
    apply(
      D,
      [
        { type: "reduce_session", reason: "time" },
        { type: "drop_session", day: "friday" },
      ],
      {
        week,
      },
    );
    expect(week).toEqual(copy);
  });
});
