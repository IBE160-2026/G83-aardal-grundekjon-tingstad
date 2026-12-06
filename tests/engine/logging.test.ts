import { describe, expect, it } from "vitest";

import {
  exerciseProgress,
  nextExerciseId,
  startingValues,
  statusText,
  type PlannedExerciseView,
} from "@/features/logging/progress";
import { goalText } from "@/features/logging/popup";
import {
  formatDuration,
  formatKg,
  formatKm,
  parseDuration,
  parseNumber,
  RUN_MESSAGES,
  SET_MESSAGES,
  validateRun,
  validateSet,
} from "@/features/logging/validation";

// Story 3.1: the pure parts of logging a set: validation, status and where to go next.

const exercise = (exerciseId: string, sets = 3): PlannedExerciseView => ({
  exerciseId,
  name: exerciseId,
  sets,
  reps: 10,
  bodyweight: false,
});

describe("validating a set", () => {
  it("accepts a decimal comma or point and 0 reps", () => {
    expect(validateSet({ load: "22,5", reps: "0" }, false)).toEqual({
      ok: true,
      values: { loadKg: 22.5, reps: 0 },
    });
    expect(validateSet({ load: 22.5, reps: 8 }, false).ok).toBe(true);
    expect(parseNumber(" 7.5 ")).toBe(7.5);
    expect(parseNumber("7,5 kg")).toBeNull();
  });

  it("gives a plain-text message per field", () => {
    expect(validateSet({ load: "-5", reps: "-1" }, false)).toEqual({
      ok: false,
      errors: { load: SET_MESSAGES.loadNegative, reps: SET_MESSAGES.repsNegative },
    });
    expect(validateSet({ load: "abc", reps: "8,5" }, false)).toEqual({
      ok: false,
      errors: { load: SET_MESSAGES.number, reps: SET_MESSAGES.repsInteger },
    });
    expect(validateSet({ load: "", reps: "101" }, false)).toEqual({
      ok: false,
      errors: { load: SET_MESSAGES.loadRequired, reps: SET_MESSAGES.repsMax },
    });
    expect(validateSet({ load: "20,3", reps: 8 }, false)).toEqual({
      ok: false,
      errors: { load: SET_MESSAGES.loadStep },
    });
  });

  it("accepts 500 kg and 100 reps, and rejects just above (code review Epic 3)", () => {
    expect(validateSet({ load: "500", reps: "100" }, false)).toEqual({
      ok: true,
      values: { loadKg: 500, reps: 100 },
    });
    expect(validateSet({ load: "500,5", reps: "8" }, false)).toEqual({
      ok: false,
      errors: { load: SET_MESSAGES.loadMax },
    });
  });

  it("takes reps only for a bodyweight exercise", () => {
    expect(validateSet({ load: null, reps: 12 }, true)).toEqual({
      ok: true,
      values: { loadKg: null, reps: 12 },
    });
    expect(validateSet({ load: "10", reps: 12 }, true)).toEqual({
      ok: false,
      errors: { load: SET_MESSAGES.loadBodyweight },
    });
  });

  it("shows a load with a decimal comma", () => {
    expect(formatKg(22.5)).toBe("22,5");
    expect(formatKg(20)).toBe("20");
  });
});

describe("session progress", () => {
  it("shows not started, N of M sets and done, as icon and text", () => {
    const planned = exercise("squat");
    const none = exerciseProgress(planned, []);
    const one = exerciseProgress(planned, [
      { exerciseId: "squat", setNumber: 1, loadKg: 20, reps: 10 },
    ]);
    const all = exerciseProgress(
      planned,
      [1, 2, 3].map((setNumber) => ({ exerciseId: "squat", setNumber, loadKg: 20, reps: 10 })),
    );
    expect([none, one, all].map(statusText)).toEqual([
      { icon: "○", text: "Ikke startet" },
      { icon: "◐", text: "1 av 3 sett" },
      { icon: "✓", text: "Ferdig" },
    ]);
    expect([none.nextSetNumber, one.nextSetNumber, all.nextSetNumber]).toEqual([1, 2, null]);
  });

  it("goes to the next unfinished exercise in list order, wrapping, and null when all are done", () => {
    const done = (id: string) =>
      exerciseProgress(exercise(id, 1), [{ exerciseId: id, setNumber: 1, loadKg: 1, reps: 1 }]);
    const open = (id: string) => exerciseProgress(exercise(id, 1), []);
    expect(nextExerciseId([open("a"), done("b"), open("c")], "b")).toBe("c");
    expect(nextExerciseId([open("a"), done("b"), done("c")], "c")).toBe("a");
    expect(nextExerciseId([done("a"), done("b")], "b")).toBeNull();
  });
});

describe("validating a run (Story 3.2)", () => {
  it("accepts km with one decimal and time as min:sec, also above 59 minutes", () => {
    expect(validateRun({ distance: "5,2", duration: "31:05" })).toEqual({
      ok: true,
      values: { distanceKm: 5.2, durationSeconds: 1865 },
    });
    expect(validateRun({ distance: 21.1, duration: "125:00" })).toEqual({
      ok: true,
      values: { distanceKm: 21.1, durationSeconds: 7500 },
    });
  });

  it("rejects zero, negative, too many decimals and too high values with a message per field", () => {
    expect(validateRun({ distance: "0", duration: "0:00" })).toEqual({
      ok: false,
      errors: { distance: RUN_MESSAGES.distancePositive, duration: RUN_MESSAGES.durationPositive },
    });
    expect(validateRun({ distance: "-1", duration: "31" })).toEqual({
      ok: false,
      errors: { distance: RUN_MESSAGES.distancePositive, duration: RUN_MESSAGES.durationFormat },
    });
    expect(validateRun({ distance: "5,25", duration: "31:75" })).toEqual({
      ok: false,
      errors: { distance: RUN_MESSAGES.distanceDecimals, duration: RUN_MESSAGES.durationFormat },
    });
    expect(validateRun({ distance: "150", duration: "700:00" })).toEqual({
      ok: false,
      errors: { distance: RUN_MESSAGES.distanceMax, duration: RUN_MESSAGES.durationMax },
    });
    expect(validateRun({ distance: "abc", duration: "" })).toEqual({
      ok: false,
      errors: { distance: RUN_MESSAGES.number, duration: RUN_MESSAGES.durationFormat },
    });
  });

  it("accepts exactly 100 km and 600:00, and rejects just above (code review Epic 3)", () => {
    expect(validateRun({ distance: "100", duration: "600:00" })).toEqual({
      ok: true,
      values: { distanceKm: 100, durationSeconds: 36000 },
    });
    expect(validateRun({ distance: "100,1", duration: "600:05" })).toEqual({
      ok: false,
      errors: { distance: RUN_MESSAGES.distanceMax, duration: RUN_MESSAGES.durationMax },
    });
  });

  it("reads and writes min:sec and km with a decimal comma", () => {
    expect(parseDuration("5:07")).toBe(307);
    expect(parseDuration("5:7")).toBeNull();
    expect(formatDuration(307)).toBe("5:07");
    expect(formatDuration(7500)).toBe("125:00");
    expect(formatKm(5.2)).toBe("5,2");
    expect(formatKm(5)).toBe("5,0");
  });
});

// Code review Epic 3 del 3: the exercise card's starting values and the popup's goal line.
describe("the steppers' starting values (Story 3.5)", () => {
  const base = { lastSet: undefined, recommended: null, lastTimeLoad: null, plannedReps: 10 };

  it.each([
    ["the recommended load over last time's", { recommended: 22.5, lastTimeLoad: 20 }, "22,5"],
    ["last time's load without a recommendation", { lastTimeLoad: 20 }, "20"],
    ["empty with neither", {}, ""],
  ])("starts the load at %s, and the reps at the planned reps", (_, input, load) => {
    expect(startingValues({ ...base, ...input })).toEqual({ load, reps: "10" });
  });

  it("starts at the last logged set's values once a set is logged, also with no load", () => {
    const input = { ...base, recommended: 22.5, lastTimeLoad: 20 };
    expect(startingValues({ ...input, lastSet: { loadKg: 25, reps: 8 } })).toEqual({
      load: "25",
      reps: "8",
    });
    expect(startingValues({ ...input, lastSet: { loadKg: null, reps: 12 } })).toEqual({
      load: "",
      reps: "12",
    });
  });
});

describe("the popup's running-goal line (Story 3.6, R14)", () => {
  it("says the goal distance with a decimal comma when this run reached it", () => {
    expect(goalText(true, { focus: "running", goal: "5k" })).toBe(
      "Du klarte 5 km! Vil du sette et nytt mål? Du finner det under Profil.",
    );
    expect(goalText(true, { focus: "running", goal: "half_marathon" })).toBe(
      "Du klarte 21,1 km! Vil du sette et nytt mål? Du finner det under Profil.",
    );
  });

  it("is null when the goal was not reached, for a strength profile, and without a profile", () => {
    expect(goalText(false, { focus: "running", goal: "10k" })).toBeNull();
    expect(goalText(true, { focus: "strength" })).toBeNull();
    expect(goalText(true, null)).toBeNull();
  });
});
