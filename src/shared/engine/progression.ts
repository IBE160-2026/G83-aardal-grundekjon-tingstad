// Progression from logs (Story 3.4, FR14, R6, R7, R12, PRD Appendix A progression table). Pure:
// the caller passes the previous week's planned values, the program's finished logs and the dates.
// The results are stored on the new plan week; nothing outside the engine recomputes them (AD-2).

import { addDays, type CalendarDate } from "../lib/dates";

import { MIN_COMPLETED_REPS } from "./logs";
import {
  DISTANCE_STEP_KM,
  INCREASE_FACTOR,
  LOAD_STEP_KG,
  MAX_BODYWEIGHT_REPS,
  MIN_RUN_INCREASE_KM,
  RECENT_RUN_DAYS,
  STEP_BACK_AFTER,
  STEP_BACK_FACTOR,
  type RunType,
} from "./plan-constants";

export type Effort = "easy" | "ok" | "hard";

/** A finished strength session as plain data. `effort` is null when it finished at midnight. */
export type StrengthLogData = {
  kind: "strength";
  date: CalendarDate;
  effort: Effort | null;
  /** Reduced by R8 (Epic 4): skipped for progression and R12. */
  reduced: boolean;
  exercises: {
    exerciseId: string;
    plannedSets: number;
    sets: { reps: number; loadKg: number | null }[];
  }[];
};

/** A finished run as plain data. `distanceKm` is null when nothing was saved. */
export type RunLogData = {
  kind: "run";
  date: CalendarDate;
  runType: RunType;
  effort: Effort | null;
  reduced: boolean;
  distanceKm: number | null;
};

export type SessionLogData = StrengthLogData | RunLogData;

/** What one logged result means for the next session (the progression table). */
export type Outcome =
  /** Completed, "easy" or "ok": increase (R6, R7); resets the R12 count. */
  | "increase"
  /** Completed "hard", or not completed: keep, and it counts towards R12. */
  | "keep_counted"
  /** Completed, finished at midnight without effort: keep, not counted. */
  | "keep_skipped"
  /** Not logged, or reduced by R8: no change and skipped. */
  | "skipped";

export type Decision = "increase" | "keep" | "step_back";

const nearestStep = (value: number, step: number) => Math.round(value / step + 1e-9) * step;
const floorStep = (value: number, step: number) => Math.floor(value / step + 1e-9) * step;

/** The outcome for one exercise of a strength session. */
export function strengthOutcome(
  log: StrengthLogData,
  exercise: StrengthLogData["exercises"][number],
): Outcome {
  if (log.reduced) return "skipped";
  const completedSets = exercise.sets.filter((s) => s.reps >= MIN_COMPLETED_REPS).length;
  const completed = completedSets >= exercise.plannedSets;
  if (!completed) return "keep_counted";
  if (log.effort === null) return "keep_skipped";
  return log.effort === "hard" ? "keep_counted" : "increase";
}

/** The outcome of a run. A saved run is completed (team decision 2026-11-28). */
export function runOutcome(log: RunLogData): Outcome {
  if (log.reduced || log.runType === "fast_short") return "skipped";
  if (log.distanceKm === null || log.distanceKm <= 0) return "keep_counted";
  if (log.effort === null) return "keep_skipped";
  return log.effort === "hard" ? "keep_counted" : "increase";
}

/**
 * The change for next week from the outcomes of one exercise or run type, in date order. R12 is
 * counted over the whole history; the value changes once per week from the previous week's results
 * (team decision 2026-11-28): a step back if one of them triggers R12, else the last one decides.
 */
export function decide(
  outcomes: readonly { date: CalendarDate; outcome: Outcome }[],
  weekStart: CalendarDate,
): Decision {
  const previousWeek = addDays(weekStart, -7);
  let count = 0;
  let stepBack = false;
  let last: Outcome | null = null;
  for (const { date, outcome } of outcomes) {
    const inPreviousWeek = date >= previousWeek && date < weekStart;
    if (outcome === "increase") count = 0;
    if (outcome === "keep_counted") {
      count += 1;
      if (count >= STEP_BACK_AFTER) {
        count = 0;
        if (inPreviousWeek) stepBack = true;
      }
    }
    if (inPreviousWeek && outcome !== "skipped") last = outcome;
  }
  if (stepBack) return "step_back";
  return last === "increase" ? "increase" : "keep";
}

export type StrengthValue = { load: number | null; reps: number; bodyweight: boolean };

/** R6 and R12 for one exercise: the next load and reps from the planned ones and a decision. */
export function nextStrengthValue(value: StrengthValue, decision: Decision): StrengthValue {
  const { load, reps, bodyweight } = value;
  if (decision === "keep") return value;
  if (bodyweight) {
    if (decision === "increase") return { ...value, reps: Math.min(MAX_BODYWEIGHT_REPS, reps + 1) };
    const lower = Math.round(reps * STEP_BACK_FACTOR);
    return { ...value, reps: Math.max(1, lower < reps ? lower : reps - 1) };
  }
  // No load yet: the plan shows sets and reps only until a load is logged (R6).
  if (load === null) return value;
  if (decision === "increase") {
    const next = nearestStep(load * INCREASE_FACTOR, LOAD_STEP_KG);
    return next > load ? { ...value, load: next } : { ...value, reps: reps + 1 };
  }
  const lower = nearestStep(load * STEP_BACK_FACTOR, LOAD_STEP_KG);
  return { ...value, load: Math.max(0, lower < load ? lower : load - LOAD_STEP_KG) };
}

/**
 * A set that was lifted with a load. A set logged with 0 reps was not done, so its load (often the
 * prefilled recommended one) was never lifted and does not count.
 */
const liftedWithLoad = (set: { reps: number; loadKg: number | null }) =>
  set.loadKg !== null && set.reps >= MIN_COMPLETED_REPS;

/** The first load the user lifted for an exercise: the starting load (R6). */
export function startingLoad(logs: readonly SessionLogData[], exerciseId: string): number | null {
  for (const log of logs) {
    if (log.kind !== "strength") continue;
    const exercise = log.exercises.find((e) => e.exerciseId === exerciseId);
    const set = exercise?.sets.find(liftedWithLoad);
    if (set && set.loadKg !== null) return set.loadKg;
  }
  return null;
}

/** The latest lifted load per exercise, for a new program (R13). */
export function latestLoads(
  logs: readonly SessionLogData[],
): { exerciseId: string; loadKg: number }[] {
  const latest = new Map<string, number>();
  for (const log of logs) {
    if (log.kind !== "strength") continue;
    for (const exercise of log.exercises) {
      const loaded = exercise.sets.filter(liftedWithLoad);
      const last = loaded.at(-1);
      if (last && last.loadKg !== null) latest.set(exercise.exerciseId, last.loadKg);
    }
  }
  return [...latest].map(([exerciseId, loadKg]) => ({ exerciseId, loadKg }));
}

/** The decision for one exercise from all strength logs. */
export function strengthDecision(
  logs: readonly SessionLogData[],
  exerciseId: string,
  weekStart: CalendarDate,
): Decision {
  const outcomes = logs.flatMap((log) => {
    if (log.kind !== "strength") return [];
    const exercise = log.exercises.find((e) => e.exerciseId === exerciseId);
    return exercise ? [{ date: log.date, outcome: strengthOutcome(log, exercise) }] : [];
  });
  return decide(outcomes, weekStart);
}

/**
 * The next load and reps for one exercise. A planned exercise without a load takes the first
 * logged load as its starting load before the decision is applied.
 */
export function progressExercise(
  planned: StrengthValue & { exerciseId: string },
  logs: readonly SessionLogData[],
  weekStart: CalendarDate,
): StrengthValue {
  const load = planned.load ?? (planned.bodyweight ? null : startingLoad(logs, planned.exerciseId));
  const decision = strengthDecision(logs, planned.exerciseId, weekStart);
  return nextStrengthValue({ load, reps: planned.reps, bodyweight: planned.bodyweight }, decision);
}

/** R7 and R12 for one run type: the next distance from the planned one and a decision. */
export function nextRunDistance(distanceKm: number, decision: Decision): number {
  if (decision === "keep") return distanceKm;
  if (decision === "increase") {
    return Math.max(
      nearestStep(distanceKm * INCREASE_FACTOR, DISTANCE_STEP_KM),
      distanceKm + MIN_RUN_INCREASE_KM,
    );
  }
  const lower = nearestStep(distanceKm * STEP_BACK_FACTOR, DISTANCE_STEP_KM);
  return Math.max(DISTANCE_STEP_KM, lower < distanceKm ? lower : distanceKm - DISTANCE_STEP_KM);
}

/** The longest run in the 30 days before `weekStart`, or null when there is none (R7). */
export function longestRecentRun(
  logs: readonly SessionLogData[],
  weekStart: CalendarDate,
): number | null {
  const from = addDays(weekStart, -RECENT_RUN_DAYS);
  const distances = logs.flatMap((log) =>
    log.kind === "run" && log.distanceKm !== null && log.date >= from && log.date < weekStart
      ? [log.distanceKm]
      : [],
  );
  return distances.length > 0 ? Math.max(...distances) : null;
}

/** The distance logged in the week before `weekStart`, over every run type (R7). */
export function previousWeekDistance(
  logs: readonly SessionLogData[],
  weekStart: CalendarDate,
): number {
  const from = addDays(weekStart, -7);
  return logs.reduce(
    (sum, log) =>
      log.kind === "run" && log.distanceKm !== null && log.date >= from && log.date < weekStart
        ? sum + log.distanceKm
        : sum,
    0,
  );
}

export type RunPlan = { runType: RunType; distanceKm: number }[];

/**
 * The next week's run distances (R7, R12). Easy short runs and the long run progress per run type;
 * the fast short run keeps its fixed distance. An increase is capped by the longest run in the last
 * 30 days (else the self-reported longest run) × 1.1, and the week's total by the previous week's
 * logged distance × 1.1: increases are undone on the easy short runs first, then the long run. A
 * cap never cuts a distance below the planned one.
 */
export function progressRuns(
  planned: RunPlan,
  logs: readonly SessionLogData[],
  weekStart: CalendarDate,
  selfReportedLongestKm: number,
): RunPlan {
  const longest = longestRecentRun(logs, weekStart) ?? selfReportedLongestKm;
  // At least one 0,5 km step above the longest run, so short runs can grow (team decision
  // 2026-11-28); the weekly cap still holds.
  const runCap = Math.max(longest * INCREASE_FACTOR, longest + MIN_RUN_INCREASE_KM);
  const next = new Map<RunType, number>();
  const increased: RunType[] = [];

  for (const runType of ["easy_short", "long"] as const) {
    const current = planned.find((r) => r.runType === runType);
    if (!current) continue;
    const outcomes = logs.flatMap((log) =>
      log.kind === "run" && log.runType === runType
        ? [{ date: log.date, outcome: runOutcome(log) }]
        : [],
    );
    const decision = decide(outcomes, weekStart);
    let distance = nextRunDistance(current.distanceKm, decision);
    if (decision === "increase") {
      if (distance > runCap + 1e-9)
        distance = Math.max(current.distanceKm, floorStep(runCap, DISTANCE_STEP_KM));
      if (distance > current.distanceKm) increased.push(runType);
    }
    next.set(runType, distance);
  }

  const apply = () =>
    planned.map((run) =>
      run.runType === "fast_short"
        ? run
        : { ...run, distanceKm: next.get(run.runType) ?? run.distanceKm },
    );
  const lastWeek = previousWeekDistance(logs, weekStart);
  if (lastWeek > 0) {
    const weekCap = lastWeek * INCREASE_FACTOR;
    const total = () => apply().reduce((sum, run) => sum + run.distanceKm, 0);
    for (const runType of ["easy_short", "long"] as const) {
      if (total() <= weekCap + 1e-9) break;
      if (!increased.includes(runType)) continue;
      const before = planned.find((r) => r.runType === runType);
      if (before) next.set(runType, before.distanceKm);
    }
  }
  return apply();
}
