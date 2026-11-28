import { describe, expect, it } from "vitest";

import {
  exerciseProgress,
  nextExerciseId,
  statusText,
  type PlannedExerciseView,
} from "@/features/logging/progress";
import { formatKg, parseNumber, SET_MESSAGES, validateSet } from "@/features/logging/validation";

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
