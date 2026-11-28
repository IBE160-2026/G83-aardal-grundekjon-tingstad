import { describe, expect, it } from "vitest";

import { pickQuote, QUOTES } from "@/features/logging/quotes";
import { MOTIVATION, motivationMessage } from "@/shared/engine/motivation";

// Story 3.6: the motivational message and the quotes after a finished session (FR17).

describe("the motivational message", () => {
  const strength = (
    exercises: { name: string; loadKg: number | null; previousLoadKg: number | null }[],
    loggedBefore = true,
  ) => motivationMessage({ kind: "strength", exercises, loggedBefore });

  it("names the exercise with the largest increase when it is heavier", () => {
    expect(
      strength([
        { name: "Knebøy", loadKg: 22.5, previousLoadKg: 20 },
        { name: "Benkpress", loadKg: 31, previousLoadKg: 30 },
      ]),
    ).toBe("Du løftet 2,5 kg mer i knebøy enn sist. Sterk økt!");
  });

  it("says it was as strong as last time when nothing is heavier or lighter", () => {
    expect(strength([{ name: "Knebøy", loadKg: 20, previousLoadKg: 20 }])).toBe(
      MOTIVATION.sameStrength,
    );
  });

  it("encourages without guilt when it is lighter", () => {
    expect(strength([{ name: "Knebøy", loadKg: 17.5, previousLoadKg: 20 }])).toBe(
      MOTIVATION.lighter,
    );
  });

  it("is plain encouragement the first time", () => {
    expect(strength([{ name: "Knebøy", loadKg: 20, previousLoadKg: null }], false)).toBe(
      MOTIVATION.first,
    );
    expect(motivationMessage({ kind: "run", distanceKm: 3, previousDistanceKm: null })).toBe(
      MOTIVATION.first,
    );
  });

  it("compares a run with the previous run of the same type", () => {
    expect(motivationMessage({ kind: "run", distanceKm: 3.5, previousDistanceKm: 3 })).toBe(
      "Du løp 0,5 km lenger enn sist. Sterk økt!",
    );
    expect(motivationMessage({ kind: "run", distanceKm: 3, previousDistanceKm: 3 })).toBe(
      MOTIVATION.sameRun,
    );
    expect(motivationMessage({ kind: "run", distanceKm: 2.5, previousDistanceKm: 3 })).toBe(
      MOTIVATION.lighter,
    );
  });

  it("does not compare bodyweight exercises by load", () => {
    expect(strength([{ name: "Armhevinger", loadKg: null, previousLoadKg: null }])).toBe(
      MOTIVATION.lighter,
    );
  });
});

describe("the quotes", () => {
  it("is a fixed list of 20–30 short English lines", () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(20);
    expect(QUOTES.length).toBeLessThanOrEqual(30);
    expect(new Set(QUOTES).size).toBe(QUOTES.length);
    for (const quote of QUOTES) expect(quote.length).toBeLessThanOrEqual(60);
  });

  it("picks a line from the list", () => {
    expect(pickQuote(() => 0)).toBe(QUOTES[0]);
    expect(pickQuote(() => 0.9999)).toBe(QUOTES.at(-1));
  });
});
