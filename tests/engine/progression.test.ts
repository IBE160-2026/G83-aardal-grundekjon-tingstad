import { describe, expect, it } from "vitest";

import {
  decide,
  latestLoads,
  nextRunDistance,
  nextStrengthValue,
  progressExercise,
  progressRuns,
  runOutcome,
  strengthOutcome,
  type Effort,
  type RunLogData,
  type SessionLogData,
  type StrengthLogData,
  type StrengthValue,
} from "@/shared/engine/progression";

// Story 3.4: one test per row of the progression table (PRD Appendix A), for strength and for
// running, plus the R6, R7 and R12 cases (NFR6, AD-18). The next week starts Monday 30 November
// 2026, so the previous week is 23–29 November.

const NEXT_WEEK = "2026-11-30";
const LAST_WEEK = "2026-11-24";

function strength(
  sets: { reps: number; loadKg: number | null }[],
  effort: Effort | null,
  options: { date?: string; plannedSets?: number; reduced?: boolean; exerciseId?: string } = {},
): StrengthLogData {
  return {
    kind: "strength",
    date: options.date ?? LAST_WEEK,
    effort,
    reduced: options.reduced ?? false,
    exercises: [
      {
        exerciseId: options.exerciseId ?? "squat",
        plannedSets: options.plannedSets ?? 3,
        sets,
      },
    ],
  };
}
const sets = (count: number, reps = 10, loadKg: number | null = 20) =>
  Array.from({ length: count }, () => ({ reps, loadKg }));

function run(
  runType: RunLogData["runType"],
  distanceKm: number | null,
  effort: Effort | null,
  options: { date?: string; reduced?: boolean } = {},
): RunLogData {
  return {
    kind: "run",
    date: options.date ?? LAST_WEEK,
    runType,
    effort,
    reduced: options.reduced ?? false,
    distanceKm,
  };
}

const squat: StrengthValue & { exerciseId: string } = {
  exerciseId: "squat",
  load: 20,
  reps: 10,
  bodyweight: false,
};
const nextSquat = (logs: SessionLogData[], planned = squat) =>
  progressExercise(planned, logs, NEXT_WEEK);
/** A fast short run last week: it adds to the weekly total (R7) but never progresses itself. */
const volume = run("fast_short", 3, "ok", { date: "2026-11-26" });
const easyShort = (logs: SessionLogData[], km = 3, longest = 10) =>
  progressRuns([{ runType: "easy_short", distanceKm: km }], logs, NEXT_WEEK, longest)[0].distanceKm;

describe("progression table: strength (per exercise)", () => {
  it("completed, easy or ok: increase by R6, and Lett and Passe are the same", () => {
    expect(nextSquat([strength(sets(3), "easy")])).toMatchObject({ load: 22 });
    expect(nextSquat([strength(sets(3), "ok")])).toMatchObject({ load: 22 });
  });

  it("completed, hard: keep", () => {
    expect(nextSquat([strength(sets(3), "hard")])).toMatchObject({ load: 20, reps: 10 });
  });

  it("partly completed: a not completed exercise keeps, a completed one follows the effort", () => {
    const log: StrengthLogData = {
      ...strength(sets(3), "ok"),
      exercises: [
        { exerciseId: "squat", plannedSets: 3, sets: sets(3) },
        { exerciseId: "row", plannedSets: 3, sets: sets(2) },
      ],
    };
    expect(nextSquat([log])).toMatchObject({ load: 22 });
    expect(progressExercise({ ...squat, exerciseId: "row" }, [log], NEXT_WEEK)).toMatchObject({
      load: 20,
    });
  });

  it("not completed: keep", () => {
    expect(nextSquat([strength([], "ok")])).toMatchObject({ load: 20 });
  });

  it("a set logged with 0 reps: the exercise is not completed, keep, and it counts for R12", () => {
    const zero = strength([...sets(2), { reps: 0, loadKg: 20 }], "ok");
    expect(nextSquat([zero])).toMatchObject({ load: 20 });
    expect(strengthOutcome(zero, zero.exercises[0])).toBe("keep_counted");
  });

  it("not logged: no change", () => {
    expect(nextSquat([])).toEqual({ load: 20, reps: 10, bodyweight: false });
  });

  it("session reduced by R8: keep, and skipped for R12", () => {
    const reduced = strength(sets(3), "easy", { reduced: true });
    expect(nextSquat([reduced])).toMatchObject({ load: 20 });
    expect(strengthOutcome(reduced, reduced.exercises[0])).toBe("skipped");
  });

  it("finished automatically at midnight: completed keeps and is not counted, not completed counts", () => {
    const auto = strength(sets(3), null);
    expect(nextSquat([auto])).toMatchObject({ load: 20 });
    expect(strengthOutcome(auto, auto.exercises[0])).toBe("keep_skipped");
    const autoPartly = strength(sets(1), null);
    expect(strengthOutcome(autoPartly, autoPartly.exercises[0])).toBe("keep_counted");
  });

  it("second hard or not completed in a row: −10 % (R12)", () => {
    const logs = [
      strength(sets(3), "hard", { date: "2026-11-17" }),
      strength(sets(1), "ok", { date: LAST_WEEK }),
    ];
    expect(nextSquat(logs)).toMatchObject({ load: 18 });
  });
});

describe("progression table: running (easy short run and long run)", () => {
  it("completed, easy or ok: increase within R7 limits", () => {
    expect(easyShort([run("easy_short", 3, "easy"), volume])).toBe(3.5);
    expect(easyShort([run("easy_short", 3, "ok"), volume])).toBe(3.5);
  });

  it("completed, hard: keep", () => {
    expect(easyShort([run("easy_short", 3, "hard")])).toBe(3);
  });

  it("partly completed and not completed: keep (a run without distance is not completed)", () => {
    expect(easyShort([run("easy_short", null, "ok")])).toBe(3);
    expect(runOutcome(run("easy_short", null, "ok"))).toBe("keep_counted");
  });

  it("not logged: no change", () => {
    expect(easyShort([])).toBe(3);
  });

  it("session reduced by R8: keep, and skipped", () => {
    const reduced = run("easy_short", 3, "easy", { reduced: true });
    expect(easyShort([reduced])).toBe(3);
    expect(runOutcome(reduced)).toBe("skipped");
  });

  it("finished automatically at midnight: keep, not counted", () => {
    const auto = run("easy_short", 3, null);
    expect(easyShort([auto])).toBe(3);
    expect(runOutcome(auto)).toBe("keep_skipped");
  });

  it("second hard in a row: −10 % (R12)", () => {
    const logs = [
      run("long", 5, "hard", { date: "2026-11-21" }),
      run("long", 5, "hard", { date: "2026-11-28" }),
    ];
    const plan = progressRuns([{ runType: "long", distanceKm: 5 }], logs, NEXT_WEEK, 10);
    expect(plan[0].distanceKm).toBe(4.5);
  });
});

describe("R6 strength", () => {
  it("takes the first logged load as the starting load", () => {
    const first = strength(sets(3, 10, 30), "hard");
    expect(nextSquat([first], { ...squat, load: null })).toMatchObject({ load: 30 });
    expect(nextSquat([strength(sets(3, 10, 30), "ok")], { ...squat, load: null })).toMatchObject({
      load: 33,
    });
  });

  it("keeps sets and reps only while no load is logged", () => {
    expect(nextSquat([strength(sets(3, 10, null), "ok")], { ...squat, load: null })).toMatchObject({
      load: null,
      reps: 10,
    });
  });

  it("rounds an increase of up to 10 % to the nearest 0,5 kg", () => {
    expect(nextStrengthValue({ load: 12.5, reps: 8, bodyweight: false }, "increase")).toEqual({
      load: 14,
      reps: 8,
      bodyweight: false,
    });
    // 47,5 × 1,1 = 52,25, which is nearest to 52,5.
    expect(nextStrengthValue({ load: 47.5, reps: 8, bodyweight: false }, "increase").load).toBe(
      52.5,
    );
  });

  it("adds one rep when rounding gives no increase", () => {
    expect(nextStrengthValue({ load: 2, reps: 10, bodyweight: false }, "increase")).toEqual({
      load: 2,
      reps: 11,
      bodyweight: false,
    });
  });

  it("adds one rep to a bodyweight exercise up to 20, and keeps 20", () => {
    const pushUp = { load: null, reps: 19, bodyweight: true };
    expect(nextStrengthValue(pushUp, "increase").reps).toBe(20);
    expect(nextStrengthValue({ ...pushUp, reps: 20 }, "increase").reps).toBe(20);
  });

  it("counts one change per week when the exercise is done twice (team decision)", () => {
    const logs = [
      strength(sets(3), "ok", { date: "2026-11-24" }),
      strength(sets(3), "ok", { date: "2026-11-26" }),
    ];
    expect(nextSquat(logs)).toMatchObject({ load: 22 });
  });

  it("gives the latest logged load per exercise for a new program", () => {
    expect(
      latestLoads([
        strength(sets(3, 10, 20), "ok", { date: "2026-11-17" }),
        strength([...sets(2, 10, 22.5)], "ok", { date: LAST_WEEK }),
      ]),
    ).toEqual([{ exerciseId: "squat", loadKg: 22.5 }]);
  });

  it("ignores the load of a set logged with 0 reps, for the starting load and a new program", () => {
    // The load stepper starts at the recommended load, so a set that was not done can carry a
    // load that was never lifted (code review Epic 3).
    const failed = strength([{ reps: 0, loadKg: 40 }, ...sets(2, 10, 30)], "ok", {
      date: LAST_WEEK,
    });
    expect(nextSquat([failed], { ...squat, load: null })).toMatchObject({ load: 30 });
    const lastSetFailed = strength([...sets(2, 10, 30), { reps: 0, loadKg: 35 }], "ok");
    expect(latestLoads([lastSetFailed])).toEqual([{ exerciseId: "squat", loadKg: 30 }]);
    expect(latestLoads([strength([{ reps: 0, loadKg: 35 }], "ok")])).toEqual([]);
  });
});

describe("R7 running", () => {
  it("progresses easy short runs and the long run separately", () => {
    const plan = progressRuns(
      [
        { runType: "easy_short", distanceKm: 3 },
        { runType: "long", distanceKm: 6 },
      ],
      [run("easy_short", 3, "hard"), run("long", 6, "ok", { date: "2026-11-28" })],
      NEXT_WEEK,
      10,
    );
    // 6 × 1,1 = 6,6, nearest 6,5.
    expect(plan.map((r) => r.distanceKm)).toEqual([3, 6.5]);
  });

  it("keeps the fast short run fixed and never counts it for R12", () => {
    const logs = [
      run("fast_short", 3, "hard", { date: "2026-11-17" }),
      run("fast_short", 3, "hard", { date: LAST_WEEK }),
    ];
    const plan = progressRuns([{ runType: "fast_short", distanceKm: 3 }], logs, NEXT_WEEK, 10);
    expect(plan[0].distanceKm).toBe(3);
    expect(runOutcome(logs[0])).toBe("skipped");
  });

  it("increases a short run by at least 0,5 km (team decision)", () => {
    expect(nextRunDistance(2, "increase")).toBe(2.5);
    expect(nextRunDistance(10, "increase")).toBe(11);
  });

  it("caps the week's distance at +10 %: easy short runs are undone first", () => {
    // A week with two easy short runs, the fixed fast short run and the long run.
    const plan = progressRuns(
      [
        { runType: "easy_short", distanceKm: 2 },
        { runType: "fast_short", distanceKm: 2 },
        { runType: "easy_short", distanceKm: 2 },
        { runType: "long", distanceKm: 3 },
      ],
      [
        run("easy_short", 2, "ok", { date: "2026-11-23" }),
        run("fast_short", 2, "ok", { date: "2026-11-25" }),
        run("easy_short", 2, "ok", { date: "2026-11-27" }),
        run("long", 3, "ok", { date: "2026-11-29" }),
      ],
      NEXT_WEEK,
      3,
    );
    // Last week 9 km: at most 9,9. 2,5 + 2 + 2,5 + 3,5 = 10,5 is too much, so the easy short runs
    // keep 2 and the long run grows to 3,5 (9,5 km).
    expect(plan.map((r) => r.distanceKm)).toEqual([2, 2, 2, 3.5]);
  });

  it("caps the week's distance at +10 %: undoes the long run when the easy short runs are not enough", () => {
    // Only one of the two easy short runs was logged, so last week was 9 km: at most 9,9.
    const plan = progressRuns(
      [
        { runType: "easy_short", distanceKm: 3 },
        { runType: "easy_short", distanceKm: 3 },
        { runType: "long", distanceKm: 6 },
      ],
      [
        run("easy_short", 3, "ok", { date: "2026-11-24" }),
        run("long", 6, "ok", { date: "2026-11-28" }),
      ],
      NEXT_WEEK,
      20,
    );
    // 3,5 + 3,5 + 6,5 = 13,5 is too much. Undoing the easy short runs gives 12,5, still too much,
    // so the long run is undone too, and nothing is cut below the planned 12 km.
    expect(plan.map((r) => r.distanceKm)).toEqual([3, 3, 6]);
  });

  it("never cuts a distance below the planned one when the week is already over the cap", () => {
    const plan = progressRuns(
      [
        { runType: "easy_short", distanceKm: 4 },
        { runType: "long", distanceKm: 6 },
      ],
      [run("long", 6, "ok", { date: "2026-11-28" })],
      NEXT_WEEK,
      20,
    );
    // Only 6 km was logged last week: at most 6,6, which 4 + 6 already exceeds; nothing is cut.
    expect(plan.map((r) => r.distanceKm)).toEqual([4, 6]);
  });

  it("caps a run at the longest recent run + 10 %, at least one step (team decision)", () => {
    // Longest recent run 4 km: the cap is max(4,4; 4,5), so the long run may grow to 4,5.
    const grows = progressRuns(
      [{ runType: "long", distanceKm: 4 }],
      [volume, run("long", 4, "ok", { date: "2026-11-28" })],
      NEXT_WEEK,
      20,
    );
    expect(grows[0].distanceKm).toBe(4.5);
    // A planned 5 km after a longest recent run of 4 km: 5,5 is above the cap of 4,5, and the cap
    // never cuts below the planned 5 km.
    const capped = progressRuns(
      [
        { runType: "easy_short", distanceKm: 3 },
        { runType: "long", distanceKm: 5 },
      ],
      [run("easy_short", 3, "ok"), run("long", 4, "ok", { date: "2026-11-28" })],
      NEXT_WEEK,
      20,
    );
    expect(capped.find((r) => r.runType === "long")?.distanceKm).toBe(5);
  });

  it("caps by runs in the last 30 days only, not by older runs or the self-reported longest run", () => {
    // An increase needs a run last week, which is always within the 30 days. So the self-reported
    // longest run (spec 3.4) never caps an increase: the cap comes from the logged runs. A planned
    // 8 km long run → 9 km, but last week's 6 km caps it at 6,6, so it stays at 8. The 9 km run
    // 40 days ago and the self-reported 20 km would both have let it grow.
    const logs = [
      run("long", 9, "ok", { date: "2026-10-21" }),
      run("long", 6, "ok", { date: LAST_WEEK }),
    ];
    expect(
      progressRuns([{ runType: "long", distanceKm: 8 }], logs, NEXT_WEEK, 20)[0].distanceKm,
    ).toBe(8);
    // Without the old run the result is the same: only the recent run decides.
    expect(
      progressRuns([{ runType: "long", distanceKm: 8 }], [logs[1]], NEXT_WEEK, 20)[0].distanceKm,
    ).toBe(8);
  });
});

describe("R12 step back", () => {
  it("skips R8-reduced and unlogged sessions without breaking the run", () => {
    const logs = [
      strength(sets(3), "hard", { date: "2026-11-10" }),
      strength(sets(3), "easy", { date: "2026-11-17", reduced: true }),
      strength(sets(3), "hard", { date: LAST_WEEK }),
    ];
    expect(nextSquat(logs)).toMatchObject({ load: 18 });
  });

  it("starts the count again after a step back", () => {
    const outcomes = [
      { date: "2026-11-10", outcome: "keep_counted" as const },
      { date: "2026-11-17", outcome: "keep_counted" as const },
      { date: LAST_WEEK, outcome: "keep_counted" as const },
    ];
    expect(decide(outcomes, NEXT_WEEK)).toBe("keep");
  });

  it("is reset by an increase", () => {
    const outcomes = [
      { date: "2026-11-10", outcome: "keep_counted" as const },
      { date: "2026-11-17", outcome: "increase" as const },
      { date: LAST_WEEK, outcome: "keep_counted" as const },
    ];
    expect(decide(outcomes, NEXT_WEEK)).toBe("keep");
  });

  it("steps a bodyweight exercise back by 10 % of the reps, at least 1", () => {
    expect(nextStrengthValue({ load: null, reps: 10, bodyweight: true }, "step_back").reps).toBe(9);
    expect(nextStrengthValue({ load: null, reps: 1, bodyweight: true }, "step_back").reps).toBe(1);
  });
});
