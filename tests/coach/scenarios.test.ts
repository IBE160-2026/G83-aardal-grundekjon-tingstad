import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { demoProvider } from "@/shared/coach-provider/demo";
import type { CoachRequest } from "@/shared/coach-provider/types";
import { applyChanges, CHANGE_REASONS } from "@/shared/engine/changes";
import { exerciseLibrarySchema } from "@/shared/engine/exercise";
import {
  generateFirstWeek,
  type EngineProfile,
  type RunSession,
  type StrengthSession,
  type WeekPlan,
} from "@/shared/engine/plan";

// Story 4.5: every Appendix C scenario that reaches a provider, plus C9, works with recorded
// replies (AD-9, AD-18, NFR6). Each message goes through the Demo provider, and the recorded
// intents are applied by the engine to the profile's first week on Monday 23 November 2026. The
// two medical scenarios are covered by Story 4.4's tests (tests/coach/medical.test.ts).

const { exercises } = exerciseLibrarySchema.parse(
  JSON.parse(readFileSync(new URL("../../data/exercises/exercises.json", import.meta.url), "utf8")),
);

const MONDAY = "2026-11-23";
const WEDNESDAY = "2026-11-25";
const THURSDAY = "2026-11-26";
const SATURDAY = "2026-11-28";

// Appendix B.
const A: EngineProfile = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 2,
  equipment: "gym",
};
const B: EngineProfile = { ...A, experience: "experienced", sessionsPerWeek: 5 };
const D: EngineProfile = {
  focus: "running",
  experience: "experienced",
  goal: "half_marathon",
  longestRunKm: 15,
  sessionsPerWeek: 4,
};

/** Sends the message to the Demo provider and applies its changes to the profile's week. */
async function scenario(profile: EngineProfile, message: string) {
  const week = generateFirstWeek({ profile, exercises, programStart: MONDAY, today: MONDAY });
  const reply = await demoProvider.reply({ message } as CoachRequest);
  if (!reply.ok) throw new Error("the Demo provider failed");
  expect(reply.changes.length).toBeGreaterThan(0);
  const result = applyChanges(week, reply.changes, {
    profile,
    exercises,
    today: MONDAY,
    loggedDates: [],
    excludedDates: [],
  });
  if (!result.ok) throw new Error(`expected a valid proposal, got: ${result.reason}`);
  return { before: week, after: result.week, reply: reply.reply };
}

const runs = (week: WeekPlan) => week.sessions as RunSession[];
const strength = (week: WeekPlan) => week.sessions as StrengthSession[];

describe("Appendix C scenarios in demo mode", () => {
  it("D: «Jeg er borte torsdag til søndag» → no sessions Thu–Sun, at most one moved earlier", async () => {
    const { before, after } = await scenario(D, "Jeg er borte torsdag til søndag");
    expect(after.sessions.every((s) => s.date < THURSDAY)).toBe(true);
    const kept = before.sessions.filter((s) => s.date < THURSDAY).length;
    expect(after.sessions.length - kept).toBeLessThanOrEqual(1);
  });

  it("D: «Jeg har bare tid til to økter denne uka» → two sessions, the long run kept", async () => {
    const { after } = await scenario(D, "Jeg har bare tid til to økter denne uka");
    expect(after.sessions).toHaveLength(2);
    expect(runs(after).some((r) => r.runType === "long")).toBe(true);
  });

  it("D: «Jeg er helt tom for energi i dag» → today's run 25 % shorter", async () => {
    const { before, after } = await scenario(D, "Jeg er helt tom for energi i dag");
    const today = (week: WeekPlan) => runs(week).find((r) => r.date === MONDAY)!;
    expect(today(before).distanceKm).toBe(7.5);
    expect(today(after).distanceKm).toBe(5.6);
    expect(runs(after).filter((r) => r.date !== MONDAY)).toEqual(
      runs(before).filter((r) => r.date !== MONDAY),
    );
  });

  it("B: «Treningssenteret er stengt …» → every exercise a home exercise, same session count", async () => {
    const { before, after } = await scenario(
      B,
      "Treningssenteret er stengt, jeg må trene hjemme uten utstyr",
    );
    expect(after.sessions).toHaveLength(before.sessions.length);
    const home = new Set(exercises.filter((e) => e.location === "both").map((e) => e.id));
    expect(strength(after).every((s) => s.exercises.every((e) => home.has(e.exerciseId)))).toBe(
      true,
    );
  });

  it.each(["Jeg er sliten i dag", "Orker ikke i dag", "Jeg er i dårlig form"])(
    "D: «%s» → today's run 25 %% shorter",
    async (message) => {
      const { after } = await scenario(D, message);
      expect(runs(after).find((r) => r.date === MONDAY)!.distanceKm).toBe(5.6);
    },
  );

  it.each(["Jeg er borte i helga", "Borte hele weekenden"])(
    "D: «%s» → no sessions Saturday and Sunday, at most one moved earlier",
    async (message) => {
      const { before, after } = await scenario(D, message);
      expect(after.sessions.every((s) => s.date < SATURDAY)).toBe(true);
      const kept = before.sessions.filter((s) => s.date < SATURDAY).length;
      expect(after.sessions.length - kept).toBeLessThanOrEqual(1);
    },
  );

  it("D: «Jeg er borte onsdag og torsdag» → no sessions those days", async () => {
    const { after } = await scenario(D, "Jeg er borte onsdag og torsdag");
    expect(after.sessions.some((s) => s.date === WEDNESDAY || s.date === THURSDAY)).toBe(false);
  });

  it.each([
    "Jeg er på reise og har ikke tilgang til treningssenter",
    "Jeg reiser bort denne uka",
    "Trener hjemme denne uka",
  ])("B: «%s» → every exercise a home exercise, same session count", async (message) => {
    const { before, after } = await scenario(B, message);
    expect(after.sessions).toHaveLength(before.sessions.length);
    const home = new Set(exercises.filter((e) => e.location === "both").map((e) => e.id));
    expect(strength(after).every((s) => s.exercises.every((e) => home.has(e.exerciseId)))).toBe(
      true,
    );
  });

  it("D: «Jeg er på reise» → the engine explains that it only applies to strength", async () => {
    const week = generateFirstWeek({ profile: D, exercises, programStart: MONDAY, today: MONDAY });
    const reply = await demoProvider.reply({ message: "Jeg er på reise" } as CoachRequest);
    if (!reply.ok) throw new Error("the Demo provider failed");
    const result = applyChanges(week, reply.changes, {
      profile: D,
      exercises,
      today: MONDAY,
      loggedDates: [],
      excludedDates: [],
    });
    expect(result).toEqual({ ok: false, reason: CHANGE_REASONS.strengthOnly });
  });

  it("C9: «Må bli ferdig på 40 min i dag» → one set fewer in the next session", async () => {
    const { before, after, reply } = await scenario(A, "Må bli ferdig på 40 min i dag");
    expect(reply).toBe("Greit! Her er et forslag:");
    const tuesday = (week: WeekPlan) => strength(week).find((s) => s.date === "2026-11-24")!;
    expect(tuesday(after).exercises.map((e) => e.sets)).toEqual(
      tuesday(before).exercises.map((e) => e.sets - 1),
    );
  });
});
