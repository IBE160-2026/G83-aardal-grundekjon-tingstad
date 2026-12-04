import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { exerciseLibrarySchema } from "@/shared/engine/exercise";
import {
  candidates,
  floorToStep,
  generateFirstWeek,
  changedDays,
  generateNextWeek,
  generateRenewedWeek,
  inferSessionsPerWeek,
  replanWeek,
  startingRunDistances,
  type EngineProfile,
  type RunningProfile,
  type RunSession,
  type StrengthProfile,
  type StrengthSession,
  type WeekPlan,
} from "@/shared/engine/plan";
import {
  BASE_SLOTS,
  DAY_PATTERNS,
  RUN_TYPES,
  STARTING_VOLUME,
  STRENGTH_TEMPLATES,
} from "@/shared/engine/plan-constants";
import { validateWeek } from "@/shared/engine/validate";

const { exercises } = exerciseLibrarySchema.parse(
  JSON.parse(readFileSync(new URL("../../data/exercises/exercises.json", import.meta.url), "utf8")),
);

// Monday 23 November 2026.
const MONDAY = "2026-11-23";

const week = (profile: EngineProfile, programStart = MONDAY, today = programStart) =>
  generateFirstWeek({ profile, exercises, programStart, today });

const strengthSessions = (profile: StrengthProfile, programStart = MONDAY) =>
  week(profile, programStart).sessions as StrengthSession[];
const runs = (profile: RunningProfile, programStart = MONDAY) =>
  week(profile, programStart).sessions as RunSession[];

const profileA: StrengthProfile = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 2,
  equipment: "gym",
};
const profileB: StrengthProfile = {
  ...profileA,
  experience: "experienced",
  sessionsPerWeek: 5,
};
const profileC: RunningProfile = {
  focus: "running",
  experience: "beginner",
  goal: "10k",
  longestRunKm: 3,
  sessionsPerWeek: 3,
};
const profileD: RunningProfile = {
  focus: "running",
  experience: "experienced",
  goal: "half_marathon",
  longestRunKm: 15,
  sessionsPerWeek: 4,
};
const profileE: StrengthProfile = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "upper_body",
  sessionsPerWeek: 3,
  equipment: "home",
};

describe("test profiles (Appendix B)", () => {
  it("A: two full-body sessions, Tue and Thu, 4 exercises of 3 x 10 and no load", () => {
    const sessions = strengthSessions(profileA);
    expect(sessions.map((s) => [s.weekday, s.template])).toEqual([
      [2, "full_body"],
      [4, "full_body"],
    ]);
    for (const session of sessions) {
      expect(session.exercises.map((e) => e.pattern)).toEqual(BASE_SLOTS.full_body);
      for (const e of session.exercises) {
        expect([e.sets, e.reps, e.load]).toEqual([3, 10, null]);
      }
    }
    // The same exercises in both sessions of the same template (Session slots).
    expect(sessions[0].exercises).toEqual(sessions[1].exercises);
  });

  it("B: Mon lower, Tue upper, Thu push, Fri pull, Sat legs, with 5, 5, 4, 4 and 4 exercises of 4 sets", () => {
    const sessions = strengthSessions(profileB);
    expect(sessions.map((s) => [s.weekday, s.template])).toEqual([
      [1, "lower"],
      [2, "upper"],
      [4, "push"],
      [5, "pull"],
      [6, "legs"],
    ]);
    expect(sessions.map((s) => s.exercises.length)).toEqual([5, 5, 4, 4, 4]);
    for (const e of sessions.flatMap((s) => s.exercises)) {
      // Full body as main focus gives no extra set; bodyweight exercises use 12 reps, loaded 8.
      expect(e.sets).toBe(4);
      expect(e.reps).toBe(e.bodyweight ? 12 : 8);
      expect(e.load).toBeNull();
    }
    // Wednesday and Sunday are rest days.
    expect(sessions.map((s) => s.weekday)).not.toContain(3);
    expect(sessions.map((s) => s.weekday)).not.toContain(7);
  });

  it("C: easy short 2 km Mon, fast short 2 km Wed, long 3 km Sat, 7 km in total", () => {
    const plan = runs(profileC);
    expect(plan.map((r) => [r.weekday, r.runType, r.distanceKm])).toEqual([
      [1, "easy_short", 2],
      [3, "fast_short", 2],
      [6, "long", 3],
    ]);
    expect(plan.reduce((sum, r) => sum + r.distanceKm, 0)).toBe(7);
  });

  it("D: easy 7.5, fast 7.5, easy 7.5 and long 15 km, 37.5 km in total", () => {
    const plan = runs(profileD);
    expect(plan.map((r) => [r.weekday, r.runType, r.distanceKm])).toEqual([
      [1, "easy_short", 7.5],
      [3, "fast_short", 7.5],
      [5, "easy_short", 7.5],
      [7, "long", 15],
    ]);
    expect(plan.reduce((sum, r) => sum + r.distanceKm, 0)).toBe(37.5);
  });

  it("E: three bodyweight full-body sessions at home; main focus upper gives push and pull 4 x 10", () => {
    const sessions = strengthSessions(profileE);
    expect(sessions.map((s) => s.weekday)).toEqual([1, 3, 6]);
    for (const session of sessions) {
      expect(session.exercises.map((e) => e.pattern)).toEqual(BASE_SLOTS.full_body);
      for (const e of session.exercises) {
        expect(e.bodyweight).toBe(true);
        expect(e.reps).toBe(10);
        expect(e.load).toBeNull();
        const upper = e.pattern === "horizontal-push" || e.pattern === "horizontal-pull";
        expect(e.sets).toBe(upper ? 4 : 3);
        const library = exercises.find((x) => x.id === e.exerciseId);
        expect(library?.location).toBe("both");
      }
    }
  });
});

describe("constants from Appendix A", () => {
  it("has the R9 day patterns", () => {
    expect(DAY_PATTERNS).toEqual({ 2: [2, 4], 3: [1, 3, 6], 4: [1, 3, 5, 7], 5: [1, 2, 4, 5, 6] });
  });

  it("has the R4 templates and run types, with the long run last", () => {
    expect(STRENGTH_TEMPLATES[4]).toEqual(["upper", "lower", "upper", "lower"]);
    expect(STRENGTH_TEMPLATES[5]).toEqual(["lower", "upper", "push", "pull", "legs"]);
    for (const types of Object.values(RUN_TYPES)) expect(types.at(-1)).toBe("long");
    expect(RUN_TYPES[5].filter((t) => t === "fast_short")).toHaveLength(2);
  });

  it("has the starting volume per experience", () => {
    expect(STARTING_VOLUME.beginner).toEqual({ sets: 3, repsWithLoad: 10, repsBodyweight: 10 });
    expect(STARTING_VOLUME.experienced).toEqual({ sets: 4, repsWithLoad: 8, repsBodyweight: 12 });
  });

  it.each([
    ["full_body", 4, 5],
    ["upper", 4, 5],
    ["lower", 4, 5],
    ["push", 3, 4],
    ["pull", 3, 4],
    ["legs", 3, 4],
  ] as const)(
    "fills %s with %i exercises for beginners and %i for experienced",
    (template, beginner, experienced) => {
      expect(BASE_SLOTS[template]).toHaveLength(beginner);
      const sessionsFor = { full_body: 2, upper: 4, lower: 4, push: 5, pull: 5, legs: 5 } as const;
      const find = (experience: "beginner" | "experienced") =>
        strengthSessions({
          ...profileA,
          experience,
          sessionsPerWeek: sessionsFor[template],
        }).find((s) => s.template === template);
      expect(find("beginner")?.exercises).toHaveLength(beginner);
      expect(find("experienced")?.exercises).toHaveLength(experienced);
    },
  );

  it("gives the extra slot to experienced full-body users by main focus", () => {
    const patterns = (mainFocus: StrengthProfile["mainFocus"]) =>
      strengthSessions({ ...profileA, experience: "experienced", mainFocus })[0].exercises.map(
        (e) => e.pattern,
      );
    expect(patterns("upper_body").at(-1)).toBe("vertical-pull");
    expect(patterns("lower_body").at(-1)).toBe("single-leg");
    expect(patterns("full_body").at(-1)).toBe("core");
  });

  it("alternates biceps and triceps between upper sessions and repeats the rest", () => {
    const sessions = strengthSessions({
      ...profileA,
      experience: "experienced",
      sessionsPerWeek: 4,
    });
    const [upper1, lower1, upper2, lower2] = sessions;
    expect(upper1.exercises.at(-1)?.pattern).toBe("biceps");
    expect(upper2.exercises.at(-1)?.pattern).toBe("triceps");
    expect(upper1.exercises.slice(0, 4)).toEqual(upper2.exercises.slice(0, 4));
    expect(lower1.exercises).toEqual(lower2.exercises);
  });

  it("gives main-focus exercises one extra set, and core none", () => {
    const sessions = strengthSessions({
      ...profileA,
      experience: "experienced",
      mainFocus: "lower_body",
      sessionsPerWeek: 4,
    });
    for (const e of sessions.flatMap((s) => s.exercises)) {
      const legs = ["squat", "hinge", "single-leg", "calf"].includes(e.pattern);
      expect(e.sets).toBe(legs ? 5 : 4);
    }
  });
});

describe("running distances", () => {
  it("rounds down to 0.5 km", () => {
    expect(floorToStep(3.4)).toBe(3);
    expect(floorToStep(7.5)).toBe(7.5);
    expect(floorToStep(2.99)).toBe(2.5);
    expect(floorToStep(0.3 * 10)).toBe(3);
  });

  it.each([
    // longest, goal, long, easy short
    [3, "10k", 3, 2],
    [15, "half_marathon", 15, 7.5],
    [12, "10k", 10, 5],
    [5.2, "5k", 5, 2.5],
    [1, "5k", 1, 1],
    [3.4, "5k", 3, 2],
    [50, "half_marathon", 21, 10.5],
  ] as const)(
    "longest %f km towards %s gives long %f and easy short %f",
    (longest, goal, long, easy) => {
      const result = startingRunDistances({ ...profileC, goal, longestRunKm: longest });
      expect(result).toEqual({ longKm: long, easyShortKm: easy, fastShortKm: easy });
    },
  );

  it("returns the fast short run's fixed distance for the program, and none for strength", () => {
    expect(week(profileC).fastShortRunKm).toBe(2);
    expect(week(profileD).fastShortRunKm).toBe(7.5);
    expect(week(profileA).fastShortRunKm).toBeNull();
  });
});

describe("a program that starts mid-week", () => {
  it("contains only the R9 days from the start date onward", () => {
    // Wednesday 25 November: three sessions are Mon, Wed, Sat.
    const plan = week({ ...profileA, sessionsPerWeek: 3 }, "2026-11-25");
    expect(plan.weekStart).toBe(MONDAY);
    expect(plan.sessions.map((s) => s.weekday)).toEqual([3, 6]);
  });

  it("keeps the long run on its day for a run that starts mid-week", () => {
    const plan = runs({ ...profileC }, "2026-11-25");
    expect(plan.map((r) => r.runType)).toEqual(["fast_short", "long"]);
  });

  it("drops days before today when today is after the program start", () => {
    const plan = week({ ...profileA, sessionsPerWeek: 3 }, MONDAY, "2026-11-26");
    expect(plan.sessions.map((s) => s.weekday)).toEqual([6]);
  });

  it("has no sessions when the program starts after the last session day", () => {
    expect(week({ ...profileA, sessionsPerWeek: 3 }, "2026-11-29").sessions).toEqual([]);
  });

  it("rejects a today outside the week of the program start", () => {
    expect(() => week(profileA, MONDAY, "2026-11-30")).toThrow(RangeError);
  });
});

describe("pattern fallback", () => {
  const home: StrengthProfile = {
    ...profileA,
    experience: "experienced",
    sessionsPerWeek: 4,
    equipment: "home",
  };
  const generate = (library: typeof exercises) =>
    (
      generateFirstWeek({
        profile: home,
        exercises: library,
        programStart: MONDAY,
        today: MONDAY,
      }).sessions as StrengthSession[]
    ).find((s) => s.template === "lower")!;

  it("uses single-leg for calf when there is no calf exercise", () => {
    const lower = generate(exercises.filter((e) => e.pattern !== "calf"));
    const patterns = lower.exercises.map((e) => e.pattern);
    expect(patterns).not.toContain("calf");
    expect(patterns.filter((p) => p === "single-leg")).toHaveLength(2);
  });

  it("leaves a slot out when neither the pattern nor its fallback has an exercise", () => {
    const lower = generate(exercises.filter((e) => e.pattern !== "squat"));
    expect(lower.exercises.map((e) => e.pattern)).not.toContain("squat");
    expect(lower.exercises).toHaveLength(4);
  });

  it("never plans a gym-only exercise at home", () => {
    for (const session of strengthSessions(home)) {
      for (const e of session.exercises) {
        expect(exercises.find((x) => x.id === e.exerciseId)?.location).toBe("both");
      }
    }
  });
});

describe("the next week (Story 2.5)", () => {
  const NEXT_MONDAY = "2026-11-30";
  const next = (profile: EngineProfile, previous: WeekPlan, monday = NEXT_MONDAY) =>
    generateNextWeek({
      previous,
      profile,
      exercises,
      weekStart: monday,
      fastShortRunKm: previous.fastShortRunKm,
      logs: [],
    });

  it.each([
    ["A", profileA],
    ["B", profileB],
    ["C", profileC],
    ["D", profileD],
    ["E", profileE],
  ] as const)(
    "%s: has every R9 day of the next week, and repeats a full first week",
    (_, profile) => {
      const first = week(profile);
      const second = next(profile, first);
      expect(second.weekStart).toBe(NEXT_MONDAY);
      expect(second.sessions.map((s) => s.weekday)).toEqual(DAY_PATTERNS[profile.sessionsPerWeek]);
      // Without logs nothing progresses: the content is the first week's, a week later (R6, R7).
      const undated = (w: WeekPlan) => w.sessions.map((s) => ({ ...s, date: "" }));
      expect(undated(second)).toEqual(undated(first));
      expect(second.fastShortRunKm).toBe(first.fastShortRunKm);
    },
  );

  it("builds a week of any later Monday, and a date inside the week means its Monday", () => {
    const later = next(profileA, week(profileA), "2026-12-17");
    expect(later.weekStart).toBe("2026-12-14");
    expect(later.sessions.map((s) => s.date)).toEqual(["2026-12-15", "2026-12-17"]);
  });

  it("copies each strength template's content by occurrence, so a changed exercise stays", () => {
    const first = week(profileB);
    const [lower, upper, ...rest] = first.sessions as StrengthSession[];
    // Another exercise of the same pattern, as a coach swap makes (Story 4.2).
    const swap = candidates(exercises, upper.exercises[0].pattern, profileB.equipment).find(
      (e) => !upper.exercises.some((p) => p.exerciseId === e.id),
    )!;
    const changedUpper: StrengthSession = {
      ...upper,
      exercises: upper.exercises.map((e, i) => (i === 0 ? { ...e, exerciseId: swap.id } : e)),
    };
    const second = next(profileB, { ...first, sessions: [lower, changedUpper, ...rest] });
    const secondUpper = (second.sessions as StrengthSession[]).find((s) => s.template === "upper");
    expect(secondUpper?.exercises).toEqual(changedUpper.exercises);
  });

  it("keeps each run type's distance, and the fast short run's fixed distance from the program", () => {
    const first = week(profileC);
    const longer = first.sessions.map((s) =>
      s.kind === "run" && s.runType === "long" ? { ...s, distanceKm: 4 } : s,
    );
    const second = generateNextWeek({
      previous: { ...first, sessions: longer },
      profile: profileC,
      exercises,
      weekStart: NEXT_MONDAY,
      fastShortRunKm: 2.5,
      logs: [],
    });
    expect((second.sessions as RunSession[]).map((r) => [r.runType, r.distanceKm])).toEqual([
      ["easy_short", 2],
      ["fast_short", 2.5],
      ["long", 4],
    ]);
    expect(second.fastShortRunKm).toBe(2.5);
  });

  it("gives starting values to a session type the partial first week did not have", () => {
    // Started on Saturday: the first week has only the long run.
    const partial = week(profileC, "2026-11-28");
    expect((partial.sessions as RunSession[]).map((r) => r.runType)).toEqual(["long"]);
    const second = next(profileC, partial);
    expect(second.sessions).toEqual(week(profileC, NEXT_MONDAY).sessions);

    const emptyStrength = week(profileA, "2026-11-27");
    expect(emptyStrength.sessions).toEqual([]);
    expect(next(profileA, emptyStrength).sessions).toEqual(week(profileA, NEXT_MONDAY).sessions);
  });

  it("never copies a gym exercise into a week at home, but uses the starting values (R5)", () => {
    const atHome: StrengthProfile = { ...profileA, equipment: "home" };
    const second = next(atHome, week(profileA));
    expect(second.sessions).toEqual(week(atHome, NEXT_MONDAY).sessions);
  });

  it("follows the current profile when the session count changed", () => {
    const second = next({ ...profileA, sessionsPerWeek: 3 }, week(profileA));
    expect(second.sessions.map((s) => s.weekday)).toEqual(DAY_PATTERNS[3]);
  });

  it("gives an experienced user with 4 sessions both arm exercises after a first week from Friday", () => {
    // Started on Friday: the first week has only the second upper session (triceps) and Sunday.
    const four: StrengthProfile = { ...profileB, sessionsPerWeek: 4 };
    const partial = week(four, "2026-11-27");
    const second = next(four, partial);
    expect(second.sessions).toEqual(week(four, NEXT_MONDAY).sessions);
    const arms = (second.sessions as StrengthSession[])
      .filter((s) => s.template === "upper")
      .flatMap((s) => s.exercises.map((e) => e.pattern))
      .filter((p) => p === "biceps" || p === "triceps");
    expect(arms).toEqual(["biceps", "triceps"]);
  });

  it.each([
    ["experience", { ...profileA, sessionsPerWeek: 3, experience: "experienced" }],
    ["main focus", { ...profileA, sessionsPerWeek: 3, mainFocus: "upper_body" }],
  ] as const)(
    "copies no session made before a change of %s in the previous week (FR3)",
    (_, changed) => {
      const before: StrengthProfile = { ...profileA, sessionsPerWeek: 3 };
      // Changed on Wednesday: Monday keeps the old content, Wednesday and Saturday get the new.
      const replanned = replanWeek({
        current: week(before),
        profile: changed,
        previousSessionsPerWeek: 3,
        exercises,
        programStart: MONDAY,
        today: "2026-11-25",
        fastShortRunKm: null,
      });
      expect(next(changed, replanned).sessions).toEqual(week(changed, NEXT_MONDAY).sessions);
    },
  );

  it("copies the latest run of each type, so a mid-week change of the longest run holds", () => {
    // 4 runs; the longest run is raised on Thursday, so Friday's easy run is new and Monday's old.
    const replanned = replanWeek({
      current: week(profileD),
      profile: { ...profileD, longestRunKm: 20 },
      previousSessionsPerWeek: 4,
      exercises,
      programStart: MONDAY,
      today: "2026-11-26",
      fastShortRunKm: null,
    });
    const [monday, , friday] = replanned.sessions as RunSession[];
    expect(friday.distanceKm).not.toBe(monday.distanceKm);
    const easy = (next({ ...profileD, longestRunKm: 20 }, replanned).sessions as RunSession[])
      .filter((r) => r.runType === "easy_short")
      .map((r) => r.distanceKm);
    expect(easy).toEqual([friday.distanceKm, friday.distanceKm]);
  });

  it.each([
    [3, [3, 6]],
    [5, [2, 4, 5, 6]],
  ] as const)(
    "leaves out Monday when 4 sessions become %i and Sunday trained the same body part (R3)",
    (count, weekdays) => {
      const four: StrengthProfile = { ...profileA, sessionsPerWeek: 4 };
      const previous = week(four);
      expect((previous.sessions.at(-1) as StrengthSession).template).toBe("lower");
      const second = next({ ...four, sessionsPerWeek: count }, previous);
      expect(second.sessions.map((s) => s.weekday)).toEqual(weekdays);
    },
  );

  it("keeps Monday when Sunday trained other body parts, or the previous week had no Sunday", () => {
    const four: StrengthProfile = { ...profileA, sessionsPerWeek: 4 };
    // Sunday lower, Monday upper.
    expect(next(four, week(four)).sessions[0].weekday).toBe(1);
    // A gap of weeks: the previous stored week's Sunday is not the day before this Monday.
    const later = next({ ...four, sessionsPerWeek: 5 }, week(four), "2026-12-07");
    expect(later.sessions[0].weekday).toBe(1);
  });

  it("is pure: the same input gives an equal week and the input is not changed", () => {
    const first = week(profileD);
    const snapshot = structuredClone(first);
    expect(next(profileD, first)).toEqual(next(profileD, first));
    expect(first).toEqual(snapshot);
  });
});

function reverseKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reverseKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .reverse()
        .map(([k, v]) => [k, reverseKeys(v)]),
    );
  }
  return value;
}

describe("replanning the rest of the week (Story 2.6)", () => {
  const WEDNESDAY = "2026-11-25";
  const SUNDAY = "2026-11-29";
  const replan = (
    current: WeekPlan,
    profile: EngineProfile,
    today: string,
    previousSessionsPerWeek = profile.sessionsPerWeek,
    programStart = MONDAY,
  ) =>
    replanWeek({
      current,
      profile,
      previousSessionsPerWeek,
      exercises,
      programStart,
      today,
      fastShortRunKm: current.fastShortRunKm,
    });
  const strengthThree: StrengthProfile = { ...profileA, sessionsPerWeek: 3 };

  it("keeps the sessions before today and gives the rest the new profile's content", () => {
    const current = week(strengthThree);
    const atHome: StrengthProfile = { ...strengthThree, equipment: "home" };

    const next = replan(current, atHome, WEDNESDAY);

    expect(next.sessions[0]).toEqual(current.sessions[0]);
    expect(next.sessions.slice(1)).toEqual(week(atHome, MONDAY, WEDNESDAY).sessions);
    for (const session of next.sessions.slice(1) as StrengthSession[]) {
      for (const e of session.exercises) {
        expect(exercises.find((x) => x.id === e.exerciseId)?.location).toBe("both");
      }
    }
  });

  it("keeps a logged session from today as it is, and replans only the others (AD-8)", () => {
    const current = week(strengthThree);
    const atHome: StrengthProfile = { ...strengthThree, equipment: "home" };

    const next = replanWeek({
      current,
      profile: atHome,
      previousSessionsPerWeek: 3,
      exercises,
      programStart: MONDAY,
      today: WEDNESDAY,
      fastShortRunKm: null,
      loggedDates: [WEDNESDAY],
    });

    // Monday (past) and Wednesday (logged today) are kept; only Saturday gets the new content.
    expect(next.sessions.map((s) => s.date)).toEqual(current.sessions.map((s) => s.date));
    expect(next.sessions.slice(0, 2)).toEqual(current.sessions.slice(0, 2));
    expect(next.sessions[2]).toEqual(week(atHome, MONDAY, WEDNESDAY).sessions.at(-1));
  });

  it("replans from Monday: every session of the week is new, and the validator passes", () => {
    const current = week(profileB);
    const upperFocus: StrengthProfile = { ...profileB, mainFocus: "upper_body" };

    const next = replan(current, upperFocus, MONDAY);

    expect(next.sessions).toEqual(week(upperFocus).sessions);
    expect(validateWeek(next, { profile: upperFocus, exercises, from: MONDAY })).toEqual([]);
  });

  it("on Sunday keeps Monday to Saturday and replans only Sunday's long run", () => {
    const current = week(profileD);
    const next = replan(current, { ...profileD, longestRunKm: 20 }, SUNDAY);
    expect(next.sessions.slice(0, 3)).toEqual(current.sessions.slice(0, 3));
    expect(next.sessions[3]).toMatchObject({ date: SUNDAY, runType: "long", distanceKm: 20 });
  });

  it("keeps this week's days when the session count changes, so R2 and R3 hold", () => {
    // 4 sessions (Mon, Wed, Fri, Sun) changed to 5 on Thursday: the new pattern would give four
    // training days in a row (Wed, Thu, Fri, Sat). This week keeps its days (decision 2026-11-28).
    const four: StrengthProfile = { ...profileA, sessionsPerWeek: 4 };
    const current = week(four);

    const next = replan(current, { ...four, sessionsPerWeek: 5 }, "2026-11-26", 4);

    expect(next.sessions).toEqual(current.sessions);
    expect(validateWeek(next, { profile: four, exercises, from: MONDAY })).toEqual([]);
  });

  it("uses the program's fixed fast short run, and new distances for the other runs", () => {
    const current = week(profileC);
    const next = replan(current, { ...profileC, longestRunKm: 6 }, MONDAY);
    expect((next.sessions as RunSession[]).map((r) => [r.runType, r.distanceKm])).toEqual([
      ["easy_short", 3],
      ["fast_short", 2],
      ["long", 6],
    ]);
    expect(next.fastShortRunKm).toBe(2);
  });

  it("replans a first week that started mid-week only from the program start", () => {
    const current = week(strengthThree, WEDNESDAY);
    const next = replan(current, { ...strengthThree, equipment: "home" }, WEDNESDAY, 3, WEDNESDAY);
    expect(next.sessions.map((s) => s.date)).toEqual(["2026-11-25", "2026-11-28"]);
  });

  it("rejects a today outside the week", () => {
    expect(() => replan(week(profileA), profileA, "2026-11-30")).toThrow(RangeError);
  });

  it("infers the session count from the days and templates, preferring the given one on a tie", () => {
    expect(inferSessionsPerWeek(week(strengthThree), MONDAY, 2)).toBe(3);
    // Started on Saturday with 3 sessions: only Saturday, a full-body session. Five sessions would
    // put legs on Saturday, so 3 is the only match.
    expect(inferSessionsPerWeek(week(strengthThree, "2026-11-28"), "2026-11-28", 5)).toBe(3);
    // From Sunday an empty week matches 2, 3 and 5 sessions: the preferred one wins if it matches,
    // else the first match.
    const empty = week(profileA, SUNDAY);
    expect(inferSessionsPerWeek(empty, SUNDAY, 5)).toBe(5);
    expect(inferSessionsPerWeek(empty, SUNDAY, 4)).toBe(2);
  });

  it("lists only the days that change, comparing content and not key order", () => {
    const current = week(strengthThree);
    const reordered: WeekPlan = {
      ...current,
      // Keys in reverse order at every level, as a database may return them.
      sessions: current.sessions.map((s) => reverseKeys(s) as typeof s),
    };
    expect(changedDays(current, reordered)).toEqual([]);

    const next = replan(current, { ...strengthThree, equipment: "home" }, WEDNESDAY);
    expect(changedDays(current, next).map((c) => c.date)).toEqual(["2026-11-25", "2026-11-28"]);

    const fewer: WeekPlan = { ...current, sessions: current.sessions.slice(0, 2) };
    expect(changedDays(current, fewer)).toEqual([
      { date: "2026-11-28", before: current.sessions[2], after: null },
    ]);
  });
});

describe("a new program after 8 weeks (Story 2.7, R13)", () => {
  const renew = (
    profile: StrengthProfile,
    loads: { exerciseId: string; loadKg: number }[] = [],
  ) => {
    const old = week(profile).sessions as StrengthSession[];
    const previousExerciseIds = old.flatMap((s) => s.exercises.map((e) => e.exerciseId));
    const renewed = generateRenewedWeek({
      profile,
      exercises,
      previousExerciseIds,
      loads,
      programStart: MONDAY,
      today: MONDAY,
    });
    return { old, previousExerciseIds, renewed: renewed.sessions as StrengthSession[] };
  };

  it("keeps the focus, the days and the templates", () => {
    const { old, renewed } = renew(profileB);
    expect(renewed.map((s) => [s.date, s.template])).toEqual(old.map((s) => [s.date, s.template]));
  });

  it("swaps every exercise whose pattern has an unused alternative where the user trains", () => {
    for (const profile of [profileA, profileB, profileE]) {
      const location = profile.equipment;
      const { previousExerciseIds, renewed } = renew(profile);
      for (const session of renewed) {
        for (const e of session.exercises) {
          if (previousExerciseIds.includes(e.exerciseId)) {
            // Kept only when the pattern has no other exercise than the ones the session used.
            const others = exercises.filter(
              (x) =>
                x.pattern === e.pattern &&
                (location === "gym" || x.location === "both") &&
                !previousExerciseIds.includes(x.id),
            );
            expect(others, `${e.exerciseId} kept although an alternative exists`).toEqual([]);
          }
        }
      }
    }
  });

  it("keeps an exercise when the library has no alternative for its pattern", () => {
    // The real library has at least two home exercises per pattern, so use one with a single
    // squat exercise at home: the squat must be kept, everything else swapped.
    const oneSquat = exercises.find((e) => e.pattern === "squat" && e.location === "both")!;
    const library = exercises.filter((e) => e.pattern !== "squat" || e.id === oneSquat.id);
    const old = generateFirstWeek({
      profile: profileE,
      exercises: library,
      programStart: MONDAY,
      today: MONDAY,
    }).sessions as StrengthSession[];
    const previousExerciseIds = old.flatMap((s) => s.exercises.map((e) => e.exerciseId));
    const renewed = generateRenewedWeek({
      profile: profileE,
      exercises: library,
      previousExerciseIds,
      loads: [{ exerciseId: oneSquat.id, loadKg: 12.5 }],
      programStart: MONDAY,
      today: MONDAY,
    }).sessions as StrengthSession[];
    const kept = renewed
      .flatMap((s) => s.exercises)
      .filter((e) => previousExerciseIds.includes(e.exerciseId));
    expect(new Set(kept.map((e) => e.exerciseId))).toEqual(new Set([oneSquat.id]));
    expect(kept.every((e) => e.load === 12.5)).toBe(true);
  });

  it("carries a logged load over to an exercise it keeps, and sets none for a new one", () => {
    const { previousExerciseIds } = renew(profileE);
    const loads = previousExerciseIds.map((exerciseId) => ({ exerciseId, loadKg: 20 }));
    const { renewed } = renew(profileE, loads);
    for (const e of renewed.flatMap((s) => s.exercises)) {
      expect(e.load).toBe(previousExerciseIds.includes(e.exerciseId) ? 20 : null);
    }
  });

  it("is deterministic and plans only from today in a mid-week start", () => {
    expect(renew(profileB).renewed).toEqual(renew(profileB).renewed);
    const midWeek = generateRenewedWeek({
      profile: profileA,
      exercises,
      previousExerciseIds: [],
      loads: [],
      programStart: "2026-11-25",
      today: "2026-11-25",
    });
    expect(midWeek.sessions.map((s) => s.date)).toEqual(["2026-11-26"]);
  });
});

describe("load guidance from the old program (Story 2.7b, R13)", () => {
  const renewWith = (
    previousExerciseIds: string[],
    loads: { exerciseId: string; loadKg: number }[],
    library = exercises,
    profile: StrengthProfile = profileA,
  ) =>
    generateRenewedWeek({
      profile,
      exercises: library,
      previousExerciseIds,
      loads,
      programStart: MONDAY,
      today: MONDAY,
    }).sessions.flatMap((s) => (s as StrengthSession).exercises);

  it("guides a swapped exercise with the old exercise of the same pattern, and sets no load", () => {
    const old = week(profileA).sessions as StrengthSession[];
    const previousExerciseIds = old.flatMap((s) => s.exercises.map((e) => e.exerciseId));
    expect(previousExerciseIds).toContain("Barbell_Squat");
    const renewed = renewWith(previousExerciseIds, [{ exerciseId: "Barbell_Squat", loadKg: 60 }]);
    const squats = renewed.filter((e) => e.pattern === "squat");
    expect(squats.length).toBeGreaterThan(0);
    for (const e of squats) {
      expect(e.exerciseId).toBe("Leg_Press");
      expect(e.load).toBeNull();
      expect(e.guide).toEqual({ exerciseId: "Barbell_Squat", loadKg: 60 });
    }
    // Only the squat pattern had a load: nothing else is guided.
    expect(renewed.filter((e) => e.guide).every((e) => e.pattern === "squat")).toBe(true);
  });

  it("keeps the guide in the next week while the exercise is not logged", () => {
    const renewed = generateRenewedWeek({
      profile: profileA,
      exercises,
      previousExerciseIds: ["Barbell_Squat"],
      loads: [{ exerciseId: "Barbell_Squat", loadKg: 60 }],
      programStart: MONDAY,
      today: MONDAY,
    });
    const next = generateNextWeek({
      previous: renewed,
      profile: profileA,
      exercises,
      weekStart: "2026-11-30",
      fastShortRunKm: null,
      logs: [],
    });
    const legPress = next.sessions
      .flatMap((s) => (s as StrengthSession).exercises)
      .filter((e) => e.exerciseId === "Leg_Press");
    expect(legPress.length).toBeGreaterThan(0);
    for (const e of legPress) {
      expect(e.guide).toEqual({ exerciseId: "Barbell_Squat", loadKg: 60 });
    }
  });

  it("gives a kept exercise its load and no guide", () => {
    const library = exercises.filter((e) => e.pattern !== "squat" || e.id === "Barbell_Squat");
    const renewed = renewWith(
      ["Barbell_Squat"],
      [{ exerciseId: "Barbell_Squat", loadKg: 40 }],
      library,
    );
    const squats = renewed.filter((e) => e.pattern === "squat");
    expect(squats.length).toBeGreaterThan(0);
    for (const e of squats) {
      expect(e.exerciseId).toBe("Barbell_Squat");
      expect(e.load).toBe(40);
      expect(e.guide).toBeUndefined();
    }
  });

  it("gives no guide to a kept exercise that was never logged", () => {
    // Both weighted squats were used, so each squat slot keeps an old one. Only Goblet_Squat has a
    // load: a kept, unlogged Barbell_Squat must not be guided by it.
    const library = exercises.filter(
      (e) => e.pattern !== "squat" || e.id === "Barbell_Squat" || e.id === "Goblet_Squat",
    );
    const renewed = renewWith(
      ["Goblet_Squat", "Barbell_Squat"],
      [{ exerciseId: "Goblet_Squat", loadKg: 24 }],
      library,
    );
    const unlogged = renewed.filter((e) => e.pattern === "squat" && e.load === null);
    expect(unlogged.length).toBeGreaterThan(0);
    for (const e of unlogged) {
      expect(e.exerciseId).toBe("Barbell_Squat");
      expect(e.guide).toBeUndefined();
    }
  });

  it("gives no guide when the old exercise of the pattern was never logged", () => {
    const renewed = renewWith(
      ["Barbell_Squat", "Romanian_Deadlift"],
      [{ exerciseId: "Romanian_Deadlift", loadKg: 50 }],
    );
    for (const e of renewed.filter((x) => x.pattern === "squat")) {
      expect(e.guide).toBeUndefined();
    }
    expect(renewed.some((e) => e.pattern === "hinge" && e.guide?.loadKg === 50)).toBe(true);
  });

  it("gives no guide to a new bodyweight exercise", () => {
    const library = exercises.filter(
      (e) => e.pattern !== "squat" || e.id === "Barbell_Squat" || e.id === "Bodyweight_Squat",
    );
    const renewed = renewWith(
      ["Barbell_Squat"],
      [{ exerciseId: "Barbell_Squat", loadKg: 60 }],
      library,
    );
    const squats = renewed.filter((e) => e.pattern === "squat");
    expect(squats.map((e) => e.exerciseId)).toContain("Bodyweight_Squat");
    for (const e of squats) {
      expect(e.bodyweight).toBe(true);
      expect(e.guide).toBeUndefined();
    }
  });

  it("takes the first old exercise in order that has a load, the same every time", () => {
    const loads = [
      { exerciseId: "Barbell_Squat", loadKg: 60 },
      { exerciseId: "Goblet_Squat", loadKg: 24 },
    ];
    const first = renewWith(["Barbell_Squat", "Goblet_Squat"], loads);
    const reversed = renewWith(["Goblet_Squat", "Barbell_Squat"], loads);
    const notLogged = renewWith(["Goblet_Squat", "Barbell_Squat"], [loads[0]]);
    const squatGuide = (list: typeof first) => list.find((e) => e.pattern === "squat")?.guide;
    expect(squatGuide(first)).toEqual({ exerciseId: "Barbell_Squat", loadKg: 60 });
    expect(squatGuide(reversed)).toEqual({ exerciseId: "Goblet_Squat", loadKg: 24 });
    expect(squatGuide(notLogged)).toEqual({ exerciseId: "Barbell_Squat", loadKg: 60 });
    expect(renewWith(["Barbell_Squat", "Goblet_Squat"], loads)).toEqual(first);
  });

  it("uses the pattern of the chosen exercise when a slot is filled from its fallback", () => {
    // No calf exercises: the calf slot of the lower session takes a single-leg exercise. Two extra
    // weighted single-leg exercises make sure both single-leg places get a new weighted one.
    const split = exercises.find((e) => e.id === "Split_Squat_with_Dumbbells")!;
    const library = [
      ...exercises.filter((e) => e.pattern !== "calf"),
      { ...split, id: "Test_Single_Leg_A" },
      { ...split, id: "Test_Single_Leg_B" },
    ];
    const experiencedFour: StrengthProfile = {
      ...profileA,
      experience: "experienced",
      sessionsPerWeek: 4,
    };
    const renewed = renewWith(
      ["Dumbbell_Lunges", "Split_Squat_with_Dumbbells"],
      [{ exerciseId: "Split_Squat_with_Dumbbells", loadKg: 20 }],
      library,
      experiencedFour,
    );
    const guided = renewed.filter((e) => e.pattern === "single-leg");
    expect(new Set(guided.map((e) => e.exerciseId))).toEqual(
      new Set(["Test_Single_Leg_A", "Test_Single_Leg_B"]),
    );
    for (const e of guided) {
      expect(e.guide).toEqual({ exerciseId: "Split_Squat_with_Dumbbells", loadKg: 20 });
    }
  });
});

describe("the next week with logs (Story 3.4)", () => {
  it("moves a logged strength exercise by R6 and keeps the rest, in both sessions of the template", () => {
    const first = week(profileA);
    const [tuesday] = first.sessions as StrengthSession[];
    const squat = tuesday.exercises[0];
    const next = generateNextWeek({
      previous: first,
      profile: profileA,
      exercises,
      weekStart: "2026-11-30",
      fastShortRunKm: null,
      logs: [
        {
          kind: "strength",
          date: tuesday.date,
          effort: "ok",
          reduced: false,
          exercises: tuesday.exercises.map((e) => ({
            exerciseId: e.exerciseId,
            plannedSets: e.sets,
            sets:
              e.exerciseId === squat.exerciseId
                ? Array.from({ length: e.sets }, () => ({ reps: e.reps, loadKg: 20 }))
                : [],
          })),
        },
      ],
    });
    for (const session of next.sessions as StrengthSession[]) {
      expect(session.exercises[0]).toMatchObject({ exerciseId: squat.exerciseId, load: 22 });
      expect(session.exercises.slice(1).every((e) => e.load === null)).toBe(true);
    }
  });

  it("moves a logged run by R7 and keeps the fast short run fixed", () => {
    const first = week(profileC);
    const runs = first.sessions as RunSession[];
    const next = generateNextWeek({
      previous: first,
      profile: profileC,
      exercises,
      weekStart: "2026-11-30",
      fastShortRunKm: first.fastShortRunKm,
      logs: runs.map((r) => ({
        kind: "run" as const,
        date: r.date,
        runType: r.runType,
        effort: "ok" as const,
        reduced: false,
        distanceKm: r.distanceKm,
      })),
    });
    // Last week 2 + 2 + 3 = 7 km: at most 7,7. The long run grows to 3,5; the easy short run is
    // undone to stay under the weekly cap; the fast short run stays fixed.
    expect((next.sessions as RunSession[]).map((r) => [r.runType, r.distanceKm])).toEqual([
      ["easy_short", 2],
      ["fast_short", 2],
      ["long", 3.5],
    ]);
  });
});
