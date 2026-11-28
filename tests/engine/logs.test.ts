import { describe, expect, it } from "vitest";

import {
  effectiveLogStatus,
  formatPace,
  reachesRunningGoal,
  runStatus,
  strengthStatus,
} from "@/shared/engine/logs";
import { toOsloDate } from "@/shared/lib/dates";

// Story 3.3: session status, the midnight rule and the running goal (FR7, AD-2, R14).

describe("the midnight rule", () => {
  it("keeps a session open until 23:59 and finishes it at 00:00 the next day (Europe/Oslo)", () => {
    const started = toOsloDate(new Date("2026-11-24T10:00:00Z"));
    // 23:59 on 24 November in Oslo is 22:59 UTC; 00:00 on the 25th is 23:00 UTC.
    const late = toOsloDate(new Date("2026-11-24T22:59:00Z"));
    const midnight = toOsloDate(new Date("2026-11-24T23:00:00Z"));
    expect(effectiveLogStatus({ status: "in_progress", startedOn: started }, late)).toBe(
      "in_progress",
    );
    expect(effectiveLogStatus({ status: "in_progress", startedOn: started }, midnight)).toBe(
      "finished",
    );
  });

  it("leaves a finished session finished", () => {
    expect(effectiveLogStatus({ status: "finished", startedOn: "2026-11-24" }, "2026-11-24")).toBe(
      "finished",
    );
  });
});

describe("strength status", () => {
  const planned = [
    { exerciseId: "squat", sets: 3 },
    { exerciseId: "row", sets: 2 },
  ];
  const set = (exerciseId: string, setNumber: number, reps = 10) => ({
    exerciseId,
    setNumber,
    reps,
  });

  it("is completed when every planned set has at least 1 rep", () => {
    const all = [1, 2, 3].map((n) => set("squat", n)).concat([1, 2].map((n) => set("row", n)));
    expect(strengthStatus(planned, all)).toBe("completed");
  });

  it("is partly completed for some sets, and a set with 0 reps does not count", () => {
    expect(strengthStatus(planned, [set("squat", 1), set("squat", 2, 0)])).toBe("partly_completed");
    const allButZero = [1, 2, 3]
      .map((n) => set("squat", n))
      .concat([set("row", 1), set("row", 2, 0)]);
    expect(strengthStatus(planned, allButZero)).toBe("partly_completed");
  });

  it("is not completed with no sets, or only sets with 0 reps", () => {
    expect(strengthStatus(planned, [])).toBe("not_completed");
    expect(strengthStatus(planned, [set("squat", 1, 0)])).toBe("not_completed");
  });
});

describe("runs and the running goal (R14)", () => {
  it("counts a saved run as completed and no run as not completed", () => {
    expect(runStatus(3.2)).toBe("completed");
    expect(runStatus(null)).toBe("not_completed");
  });

  it("is reached at, not below, and above the goal distance, only for a completed run", () => {
    expect(reachesRunningGoal("10k", "completed", 10)).toBe(true);
    expect(reachesRunningGoal("10k", "completed", 9.9)).toBe(false);
    expect(reachesRunningGoal("10k", "completed", 12)).toBe(true);
    expect(reachesRunningGoal("half_marathon", "completed", 21.1)).toBe(true);
    expect(reachesRunningGoal("5k", "not_completed", 5)).toBe(false);
  });
});

describe("pace (Story 3.5)", () => {
  it("formats time per km as m:ss, rounded to the nearest second", () => {
    expect(formatPace(1865, 5.2)).toBe("5:59");
    // 1799 s over 6 km is 4:59.83 per km, which rounds to 5:00.
    expect(formatPace(1799, 6)).toBe("5:00");
    expect(formatPace(342, 1)).toBe("5:42");
    expect(formatPace(3600, 10)).toBe("6:00");
  });

  it("gives no pace without a distance or a time", () => {
    expect(formatPace(1800, 0)).toBeNull();
    expect(formatPace(0, 5)).toBeNull();
  });
});
