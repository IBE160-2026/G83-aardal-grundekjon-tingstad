// The closed set of plan changes the coach may propose (Story 4.2, AD-10, FR10, FR12). The model
// names days and exercises in words; the engine resolves them, sets every number (R8), checks the
// rules and returns the new week, or the reason it breaks a rule. Pure, like the rest of the engine.

import { z } from "zod";

import { addDays, isoWeekday, type CalendarDate } from "../lib/dates";

import type { Exercise, MovementPattern } from "./exercise";
import {
  candidates,
  changedDays,
  type DayChange,
  type EngineProfile,
  type PlannedExercise,
  type PlannedSession,
  type WeekPlan,
} from "./plan";
import {
  PATTERN_FALLBACK,
  STARTING_VOLUME,
  TEMPLATE_BODY_PARTS,
  type Weekday,
} from "./plan-constants";
import { MAX_CONSECUTIVE_TRAINING_DAYS } from "./validate";

export const DAY_NAMES = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;
export type DayName = (typeof DAY_NAMES)[number];

/** Norwegian day names for the explanations, lower case inside a sentence. */
const DAY_NAMES_NO: Record<DayName, string> = {
  monday: "mandag",
  tuesday: "tirsdag",
  wednesday: "onsdag",
  thursday: "torsdag",
  friday: "fredag",
  saturday: "lørdag",
  sunday: "søndag",
};

/** R8: a run that is reduced is 25 % shorter. */
export const RUN_REDUCTION_FACTOR = 0.75;
/** R8: a strength session that is reduced has one set fewer per exercise, never fewer than one. */
export const SET_REDUCTION = 1;

const day = z.enum(DAY_NAMES);

/** One plan change. The model supplies only these fields: no numbers, ids or dates. */
export const planChangeSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("exclude_days"), days: z.array(day).min(1).max(7) }),
  z.strictObject({ type: z.literal("move_session"), from: day, to: day }),
  z.strictObject({ type: z.literal("drop_session"), day }),
  z.strictObject({ type: z.literal("reduce_session"), reason: z.enum(["energy", "time"]) }),
  z.strictObject({ type: z.literal("swap_exercise"), exercise: z.string().trim().min(1).max(100) }),
  z.strictObject({ type: z.literal("swap_to_bodyweight") }),
]);
export const planChangesSchema = z.array(planChangeSchema).max(10);
export type PlanChange = z.infer<typeof planChangeSchema>;

export type ChangeContext = {
  profile: EngineProfile;
  exercises: readonly Exercise[];
  /** Today in Europe/Oslo: days before it are never changed (AD-8). */
  today: CalendarDate;
  /** Dates of sessions with a log, in progress or finished: never changed (AD-8). */
  loggedDates: readonly CalendarDate[];
  /** Days of this week the user has already told the coach they cannot train. */
  excludedDates: readonly CalendarDate[];
};

export type ChangeResult =
  | {
      ok: true;
      week: WeekPlan;
      /** The changed days, for the before → after lines. */
      days: DayChange[];
      /** Every excluded day of the week after the change, stored on approval (Story 4.3). */
      excludedDates: CalendarDate[];
      /**
       * For each session of the new week, the index in the input week of the session it came
       * from, so a moved, reduced or swapped session keeps its slot (AD-8, Story 4.3).
       */
      origins: number[];
    }
  | { ok: false; reason: string };

/** The explanations, each a sentence without the final full stop (UX-DR24 adds the rest). */
export const CHANGE_REASONS = {
  past: "Jeg kan ikke endre dager som har vært, eller økter du allerede har logget",
  noSession: (name: DayName) => `Du har ingen økt på ${DAY_NAMES_NO[name]} som kan endres`,
  taken: (name: DayName) => `Du har allerede en økt på ${DAY_NAMES_NO[name]}`,
  excluded: (name: DayName) => `Du har sagt at du ikke kan trene på ${DAY_NAMES_NO[name]}`,
  streak: "Da blir det mer enn tre treningsdager på rad",
  sameMuscles: "Da trener du de samme musklene to dager på rad",
  hardRuns: "Da blir det to harde løpeturer to dager på rad",
  keySession: "Langturen er ukas viktigste økt, så den bør bli stående",
  noReducible: "Du har ingen flere økter denne uka som kan gjøres kortere",
  strengthOnly: "Det gjelder bare styrkeøkter, og planen din er løping",
  noExercise: (name: string) => `Jeg finner ikke ${name} i øktene dine fra i dag`,
  noAlternative: (name: string) => `Jeg finner ingen annen øvelse som kan erstatte ${name}`,
  nothing: "Endringen ville ikke gjort noen forskjell i planen",
} as const;

class RuleBreak extends Error {}

const dateOf = (week: WeekPlan, name: DayName): CalendarDate =>
  addDays(week.weekStart, DAY_NAMES.indexOf(name));

const byDate = (a: PlannedSession, b: PlannedSession) => a.date.localeCompare(b.date);

const isHardRun = (s: PlannedSession) =>
  s.kind === "run" && (s.runType === "long" || s.runType === "fast_short");

/**
 * The first rule a week of sessions breaks, or null: R2 (at most three training days in a row)
 * and R3 (no heavy work for the same body part, and no two hard runs, on consecutive days).
 */
export function scheduleProblem(sessions: readonly PlannedSession[]): string | null {
  const sorted = [...sessions].sort(byDate);
  let streak = 0;
  for (let i = 0; i < sorted.length; i++) {
    const previous = sorted[i - 1];
    const current = sorted[i];
    const consecutive = previous && addDays(previous.date, 1) === current.date;
    streak = consecutive ? streak + 1 : 1;
    if (streak > MAX_CONSECUTIVE_TRAINING_DAYS) return CHANGE_REASONS.streak;
    if (!consecutive) continue;
    if (previous.kind === "strength" && current.kind === "strength") {
      const shared = TEMPLATE_BODY_PARTS[previous.template].some((part) =>
        TEMPLATE_BODY_PARTS[current.template].includes(part),
      );
      if (shared) return CHANGE_REASONS.sameMuscles;
    }
    if (isHardRun(previous) && isHardRun(current)) return CHANGE_REASONS.hardRuns;
  }
  return null;
}

/**
 * Applies a list of plan changes to the current week in order. Returns the new week and the
 * changed days, or the first rule the result breaks; the input is never modified.
 */
export function applyChanges(
  week: WeekPlan,
  changes: readonly PlanChange[],
  context: ChangeContext,
): ChangeResult {
  const origin = new Map<PlannedSession, number>();
  const sessions = week.sessions.map((session, index) => {
    const copy = structuredClone(session);
    origin.set(copy, index);
    return copy;
  });
  const state: State = {
    sessions: sessions.sort(byDate),
    excluded: new Set(context.excludedDates),
    origin,
  };
  try {
    for (const change of changes) applyOne(week, state, change, context);
    const problem = scheduleProblem(state.sessions);
    if (problem) throw new RuleBreak(problem);

    const after: WeekPlan = { ...week, sessions: state.sessions.sort(byDate) };
    const days = changedDays(week, after);
    if (days.length === 0) throw new RuleBreak(CHANGE_REASONS.nothing);
    return {
      ok: true,
      week: after,
      days,
      excludedDates: [...state.excluded].sort(),
      origins: after.sessions.map((session) => state.origin.get(session) ?? -1),
    };
  } catch (error) {
    if (error instanceof RuleBreak) return { ok: false, reason: error.message };
    throw error;
  }
}

type State = {
  sessions: PlannedSession[];
  excluded: Set<CalendarDate>;
  /** Where each working session came from in the input week. */
  origin: Map<PlannedSession, number>;
};

function applyOne(week: WeekPlan, state: State, change: PlanChange, context: ChangeContext) {
  const editable = (s: PlannedSession) =>
    s.date >= context.today && !context.loggedDates.includes(s.date);
  const sessionOn = (name: DayName) => state.sessions.find((s) => s.date === dateOf(week, name));

  switch (change.type) {
    case "exclude_days": {
      const named = change.days.map((name) => dateOf(week, name));
      const dates = named.filter((d) => d >= context.today);
      // Only days that have passed: nothing to exclude, and the plan for them is fixed (AD-8).
      if (named.length > 0 && dates.length === 0) throw new RuleBreak(CHANGE_REASONS.past);
      const hit = state.sessions.filter((s) => dates.includes(s.date));
      if (hit.some((s) => !editable(s))) throw new RuleBreak(CHANGE_REASONS.past);
      dates.forEach((date) => state.excluded.add(date));
      state.sessions = state.sessions.filter((s) => !dates.includes(s.date));
      // At most one session is moved (Appendix C): the key session is tried first (R10), then the
      // others by date; the first that fits on a free day is moved and the rest are dropped.
      const ordered = [...hit].sort(
        (a, b) => Number(isLongRun(b)) - Number(isLongRun(a)) || byDate(a, b),
      );
      ordered.some((session) => moveToFreeDay(week, state, session, context));
      return;
    }
    case "move_session": {
      const session = sessionOn(change.from);
      if (!session) throw new RuleBreak(CHANGE_REASONS.noSession(change.from));
      if (!editable(session)) throw new RuleBreak(CHANGE_REASONS.past);
      if (change.from === change.to) throw new RuleBreak(CHANGE_REASONS.nothing);
      const target = dateOf(week, change.to);
      if (target < context.today) throw new RuleBreak(CHANGE_REASONS.past);
      if (state.excluded.has(target)) throw new RuleBreak(CHANGE_REASONS.excluded(change.to));
      if (sessionOn(change.to)) throw new RuleBreak(CHANGE_REASONS.taken(change.to));
      placeOn(session, target);
      return;
    }
    case "drop_session": {
      const session = sessionOn(change.day);
      if (!session) throw new RuleBreak(CHANGE_REASONS.noSession(change.day));
      if (!editable(session)) throw new RuleBreak(CHANGE_REASONS.past);
      const otherRuns = state.sessions.filter((s) => s !== session && s.kind === "run");
      if (isLongRun(session) && otherRuns.length > 0) {
        throw new RuleBreak(CHANGE_REASONS.keySession);
      }
      state.sessions = state.sessions.filter((s) => s !== session);
      return;
    }
    case "reduce_session": {
      // R8: today's session, or the next planned one if there is none today.
      const target =
        state.sessions.find((s) => s.date === context.today && editable(s)) ??
        state.sessions.find((s) => s.date > context.today && editable(s));
      if (!target) throw new RuleBreak(CHANGE_REASONS.noReducible);
      reduce(target);
      return;
    }
    case "swap_exercise": {
      if (context.profile.focus !== "strength") throw new RuleBreak(CHANGE_REASONS.strengthOnly);
      const wanted = change.exercise.toLocaleLowerCase("nb");
      const named = context.exercises.find((e) => e.nameNo.toLocaleLowerCase("nb") === wanted);
      const targets = state.sessions.filter(
        (s) =>
          editable(s) &&
          s.kind === "strength" &&
          s.exercises.some((e) => e.exerciseId === named?.id),
      );
      if (!named || targets.length === 0) {
        throw new RuleBreak(CHANGE_REASONS.noExercise(change.exercise));
      }
      for (const session of targets) {
        if (session.kind !== "strength") continue;
        session.exercises = session.exercises.map((planned) => {
          if (planned.exerciseId !== named.id) return planned;
          const replacement = alternative(planned.pattern, session.exercises, named.id, context);
          if (!replacement) throw new RuleBreak(CHANGE_REASONS.noAlternative(named.nameNo));
          return {
            ...planned,
            exerciseId: replacement.id,
            pattern: replacement.pattern,
            bodyweight: replacement.bodyweight,
            load: null,
          };
        });
      }
      return;
    }
    case "swap_to_bodyweight": {
      if (context.profile.focus !== "strength") throw new RuleBreak(CHANGE_REASONS.strengthOnly);
      const reps = STARTING_VOLUME[context.profile.experience].repsBodyweight;
      for (const session of state.sessions) {
        if (session.kind !== "strength" || !editable(session)) continue;
        const chosen: PlannedExercise[] = [];
        for (const planned of session.exercises) {
          const current = context.exercises.find((e) => e.id === planned.exerciseId);
          if (current?.location === "both") {
            chosen.push(planned);
            continue;
          }
          const home = homeExercise(planned.pattern, [...chosen, ...session.exercises], context);
          if (!home) throw new RuleBreak(CHANGE_REASONS.noAlternative(current?.nameNo ?? ""));
          chosen.push({
            ...planned,
            exerciseId: home.id,
            pattern: home.pattern,
            bodyweight: home.bodyweight,
            reps,
            load: null,
          });
        }
        session.exercises = chosen;
      }
      return;
    }
  }
}

function isLongRun(session: PlannedSession): boolean {
  return session.kind === "run" && session.runType === "long";
}

function placeOn(session: PlannedSession, date: CalendarDate) {
  session.date = date;
  session.weekday = isoWeekday(date) as Weekday;
}

/**
 * Moves a session from an excluded day to the nearest free day from today: earlier days first
 * (Appendix C), then later ones. A day is used only if R2 and R3 still hold; otherwise the session
 * stays dropped, which is always allowed when the user cannot train. Returns whether it moved.
 */
function moveToFreeDay(
  week: WeekPlan,
  state: State,
  session: PlannedSession,
  context: ChangeContext,
): boolean {
  const original = session.date;
  const days = Array.from({ length: 7 }, (_, i) => addDays(week.weekStart, i));
  const earlier = days.filter((d) => d < original).reverse();
  const later = days.filter((d) => d > original);
  for (const date of [...earlier, ...later]) {
    if (date < context.today || state.excluded.has(date)) continue;
    if (state.sessions.some((s) => s.date === date)) continue;
    const moved = { ...structuredClone(session), date, weekday: isoWeekday(date) as Weekday };
    if (scheduleProblem([...state.sessions, moved]) === null) {
      state.origin.set(moved, state.origin.get(session) ?? -1);
      state.sessions.push(moved);
      return true;
    }
  }
  return false;
}

/** R8: one set fewer per exercise, or a 25 % shorter run, counted from the full value. */
function reduce(session: PlannedSession) {
  if (session.kind === "strength") {
    session.exercises = session.exercises.map((e) => {
      const full = e.fullSets ?? e.sets;
      return { ...e, sets: Math.max(1, full - SET_REDUCTION), fullSets: full };
    });
    return;
  }
  const full = session.fullDistanceKm ?? session.distanceKm;
  session.distanceKm = Math.round(full * RUN_REDUCTION_FACTOR * 10) / 10;
  session.fullDistanceKm = full;
}

/** Another exercise of the same pattern, where the user trains, not in the session (Story 4.2). */
function alternative(
  pattern: MovementPattern,
  inSession: readonly PlannedExercise[],
  replacing: string,
  context: ChangeContext,
): Exercise | undefined {
  if (context.profile.focus !== "strength") return undefined;
  const used = new Set(inSession.map((e) => e.exerciseId));
  return candidates(context.exercises, pattern, context.profile.equipment).find(
    (e) => e.id !== replacing && !used.has(e.id),
  );
}

/** A home exercise of the same (or fallback) pattern that is not already in the session. */
function homeExercise(
  pattern: MovementPattern,
  inSession: readonly PlannedExercise[],
  context: ChangeContext,
): Exercise | undefined {
  const used = new Set(inSession.map((e) => e.exerciseId));
  const patterns = [pattern, PATTERN_FALLBACK[pattern]].filter((p): p is MovementPattern => !!p);
  for (const p of patterns) {
    const found = candidates(context.exercises, p, "home").find((e) => !used.has(e.id));
    if (found) return found;
  }
  return undefined;
}
