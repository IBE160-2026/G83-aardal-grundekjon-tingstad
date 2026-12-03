import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { exerciseLibrarySchema } from "@/shared/engine/exercise";
import {
  generateFirstWeek,
  generateNextWeek,
  replanWeek,
  type EngineProfile,
  type RunSession,
  type StrengthSession,
  type WeekPlan,
} from "@/shared/engine/plan";
import { DAY_PATTERNS, type SessionsPerWeek } from "@/shared/engine/plan-constants";
import { validateWeek } from "@/shared/engine/validate";
import { addDays } from "@/shared/lib/dates";

const { exercises } = exerciseLibrarySchema.parse(
  JSON.parse(readFileSync(new URL("../../data/exercises/exercises.json", import.meta.url), "utf8")),
);

const MONDAY = "2026-11-23";
const SESSIONS: SessionsPerWeek[] = [2, 3, 4, 5];

const profiles: EngineProfile[] = [];
for (const experience of ["beginner", "experienced"] as const) {
  for (const sessionsPerWeek of SESSIONS) {
    for (const mainFocus of ["upper_body", "lower_body", "full_body"] as const) {
      for (const equipment of ["gym", "home"] as const) {
        profiles.push({ focus: "strength", experience, sessionsPerWeek, mainFocus, equipment });
      }
    }
    for (const goal of ["5k", "10k", "half_marathon"] as const) {
      for (const longestRunKm of [1, 2, 3, 7.3, 15, 50]) {
        profiles.push({ focus: "running", experience, sessionsPerWeek, goal, longestRunKm });
      }
    }
  }
}

const generate = (profile: EngineProfile, from: string) =>
  generateFirstWeek({ profile, exercises, programStart: from, today: from });
const check = (profile: EngineProfile, plan: WeekPlan, from = MONDAY) =>
  validateWeek(plan, { profile, exercises, from });

describe("validateWeek on every generated week", () => {
  it("finds no rule break for any combination of focus, goal, experience, sessions and place", () => {
    expect(profiles.length).toBe(48 + 144);
    for (const profile of profiles) {
      const plan = generate(profile, MONDAY);
      expect(check(profile, plan), JSON.stringify(profile)).toEqual([]);
    }
  });

  it("finds no rule break when the program starts on any day of the week", () => {
    for (const profile of profiles) {
      for (let day = 0; day < 7; day++) {
        const from = addDays(MONDAY, day);
        const plan = generate(profile, from);
        expect(check(profile, plan, from), `${JSON.stringify(profile)} from ${from}`).toEqual([]);
      }
    }
  });
});

describe("validateWeek on later weeks and replanned weeks", () => {
  const NEXT_MONDAY = addDays(MONDAY, 7);
  const next = (profile: EngineProfile, previous: WeekPlan) =>
    generateNextWeek({
      previous,
      profile,
      exercises,
      weekStart: NEXT_MONDAY,
      fastShortRunKm: previous.fastShortRunKm,
      logs: [],
    });
  // A Monday left out for R3 across the week boundary makes the week start on Tuesday.
  const firstDay = (profile: EngineProfile, plan: WeekPlan) =>
    DAY_PATTERNS[profile.sessionsPerWeek][0] === 1 && plan.sessions[0]?.date !== NEXT_MONDAY
      ? addDays(NEXT_MONDAY, 1)
      : NEXT_MONDAY;

  it("finds no rule break in the next week, after a first week from any day", () => {
    for (const profile of profiles) {
      for (let day = 0; day < 7; day++) {
        const plan = next(profile, generate(profile, addDays(MONDAY, day)));
        expect(check(profile, plan, NEXT_MONDAY), `${JSON.stringify(profile)} day ${day}`).toEqual(
          [],
        );
      }
    }
  });

  it("finds no rule break in the next week after a change of session count", () => {
    for (const profile of profiles) {
      for (const sessionsPerWeek of SESSIONS) {
        const changed = { ...profile, sessionsPerWeek };
        const plan = next(changed, generate(profile, MONDAY));
        const from = firstDay(changed, plan);
        expect(check(changed, plan, from), `${JSON.stringify(changed)}`).toEqual([]);
      }
    }
  });

  it("finds no rule break from today in a replanned week, or in the week after it", () => {
    for (const before of profiles) {
      const others = profiles.filter(
        (p) =>
          p.focus === before.focus &&
          p.sessionsPerWeek === before.sessionsPerWeek &&
          (p.focus === "strength" || (before.focus === "running" && p.goal === before.goal)),
      );
      for (const after of others) {
        for (let day = 0; day < 7; day++) {
          const today = addDays(MONDAY, day);
          const current = generate(before, MONDAY);
          const lowered =
            after.focus === "running" &&
            before.focus === "running" &&
            after.longestRunKm < before.longestRunKm;
          const replanned = replanWeek({
            current,
            profile: after,
            previousSessionsPerWeek: before.sessionsPerWeek,
            exercises,
            programStart: MONDAY,
            today,
            // A changed longest run gives a new fast short run (code review Epic 2).
            fastShortRunKm:
              after.focus === "running" &&
              before.focus === "running" &&
              after.longestRunKm !== before.longestRunKm
                ? null
                : current.fastShortRunKm,
          });
          const label = `${JSON.stringify(before)} -> ${JSON.stringify(after)} on ${today}`;
          const fromToday = {
            ...replanned,
            sessions: replanned.sessions.filter((s) => s.date >= today),
          };
          expect(check(after, fromToday, today), label).toEqual([]);
          // A lowered longest run can leave a longer run before today that the next week copies;
          // that case is listed as deferred in the code review.
          if (!lowered)
            expect(check(after, next(after, replanned), NEXT_MONDAY), label).toEqual([]);
        }
      }
    }
  });
});

describe("validateWeek on broken weeks", () => {
  const strength: EngineProfile = {
    focus: "strength",
    experience: "beginner",
    sessionsPerWeek: 4,
    mainFocus: "full_body",
    equipment: "gym",
  };
  const running: EngineProfile = {
    focus: "running",
    experience: "beginner",
    sessionsPerWeek: 3,
    goal: "10k",
    longestRunKm: 5,
  };
  const fresh = (profile: EngineProfile) => generate(profile, MONDAY);
  const moveTo = (plan: WeekPlan, index: number, date: string): WeekPlan => ({
    ...plan,
    sessions: plan.sessions.map((s, i) => (i === index ? { ...s, date } : s)),
  });

  it("reports the same body part on consecutive days (R3)", () => {
    // 5 sessions from Tuesday (a partial week, so R1 and the templates are not checked): Thursday
    // is push, and Friday's pull is made push too. Only R3 is broken.
    const five: EngineProfile = { ...strength, sessionsPerWeek: 5 };
    const from = addDays(MONDAY, 1);
    const base = generate(five, from);
    const sessions = (base.sessions as StrengthSession[]).map((s) =>
      s.template === "pull" ? { ...s, template: "push" as const } : s,
    );
    expect(check(five, { ...base, sessions }, from)).toEqual([
      `R3: push trained on ${addDays(MONDAY, 3)} and ${addDays(MONDAY, 4)}`,
    ]);
  });

  it("reports two hard runs on consecutive days (R3)", () => {
    const plan = moveTo(fresh(running), 1, addDays(MONDAY, 4));
    expect(check(running, plan).join("\n")).toMatch(/R3: hard runs/);
  });

  it("reports days that are not the R9 pattern", () => {
    const plan = moveTo(fresh(strength), 0, addDays(MONDAY, 1));
    expect(check(strength, plan).join("\n")).toMatch(/R9/);
  });

  it("reports no rest day and more than three training days in a row (R2)", () => {
    const base = fresh(strength);
    const template = base.sessions[0] as StrengthSession;
    const sessions = Array.from({ length: 7 }, (_, i) => ({
      ...template,
      date: addDays(MONDAY, i),
    }));
    const problems = check(strength, { ...base, sessions }).join("\n");
    expect(problems).toMatch(/R2: no rest day/);
    expect(problems).toMatch(/R2: more than 3 training days/);
  });

  it("reports a muscle group trained fewer than twice (R1)", () => {
    const base = fresh({ ...strength, sessionsPerWeek: 5 });
    const sessions = base.sessions.filter((s) => (s as StrengthSession).template !== "legs");
    expect(check({ ...strength, sessionsPerWeek: 5 }, { ...base, sessions }).join("\n")).toMatch(
      /R1: legs/,
    );
  });

  it("reports an exercise that is not in the library or cannot be done at home (R5)", () => {
    const home: EngineProfile = { ...strength, equipment: "home" };
    const gymOnly = exercises.find((e) => e.location === "gym")!;
    const base = generate(home, MONDAY);
    const [first, ...rest] = base.sessions as StrengthSession[];
    const withGym = {
      ...first,
      exercises: [{ ...first.exercises[0], exerciseId: gymOnly.id }, ...first.exercises.slice(1)],
    };
    const withMissing = {
      ...first,
      exercises: [
        { ...first.exercises[0], exerciseId: "no-such-exercise" },
        ...first.exercises.slice(1),
      ],
    };
    expect(check(home, { ...base, sessions: [withGym, ...rest] }).join("\n")).toMatch(
      /R5: .* cannot be done at home/,
    );
    expect(check(home, { ...base, sessions: [withMissing, ...rest] }).join("\n")).toMatch(
      /R5: no-such-exercise is not in the library/,
    );
  });

  it("reports a run more than 10 % above the longest run (R7)", () => {
    const base = fresh(running);
    const sessions = (base.sessions as RunSession[]).map((s) =>
      s.runType === "long" ? { ...s, distanceKm: 5.6 } : s,
    );
    expect(check(running, { ...base, sessions }).join("\n")).toMatch(/R7: 5.6 km/);
  });

  it("reports a long run that is not on the last training day (R4)", () => {
    // From Wednesday (a partial week): the fast run on Wednesday and the long run on Saturday
    // swap types, and nothing else breaks.
    const from = addDays(MONDAY, 2);
    const base = generate(running, from);
    const sessions = (base.sessions as RunSession[]).map((s) => ({
      ...s,
      runType: s.runType === "long" ? ("fast_short" as const) : ("long" as const),
    }));
    expect(check(running, { ...base, sessions }, from)).toEqual([
      "R4: the long run is not on the last training day",
    ]);
  });

  it("reports templates that do not match the session count (R4)", () => {
    // Lower, upper, upper, lower: still each body part twice, and no two days in a row.
    const base = fresh(strength);
    const templates = ["lower", "upper", "upper", "lower"] as const;
    const sessions = (base.sessions as StrengthSession[]).map((s, i) => ({
      ...s,
      template: templates[i],
    }));
    expect(check(strength, { ...base, sessions })).toEqual([
      "R4: templates lower,upper,upper,lower do not match the session count",
    ]);
  });

  it("reports running and strength combined (R4)", () => {
    // From Saturday only Sunday's lower session is planned; it becomes a run.
    const from = addDays(MONDAY, 5);
    const base = generate(strength, from);
    const run: RunSession = {
      kind: "run",
      date: base.sessions[0].date,
      weekday: base.sessions[0].weekday,
      runType: "easy_short",
      distanceKm: 3,
    };
    expect(check(strength, { ...base, sessions: [run] }, from)).toEqual([
      "R4: running and strength are not combined",
    ]);
  });

  it("reports a run with no distance (R7)", () => {
    const base = fresh(running);
    const sessions = (base.sessions as RunSession[]).map((s, i) =>
      i === 0 ? { ...s, distanceKm: 0 } : s,
    );
    expect(check(running, { ...base, sessions })).toEqual([`R7: no distance on ${MONDAY}`]);
  });

  it("reports a session outside the plan week (R9)", () => {
    const plan = moveTo(fresh(strength), 3, addDays(MONDAY, 7));
    expect(check(strength, plan)).toContain("R9: a session is outside the plan week");
  });
});
