// The plan engine (AD-2): a pure function from plain data to a week of sessions. No database,
// clock, network or framework; the caller passes the profile, the library and the dates.

import { addDays, isoWeekday, weekStart, type CalendarDate } from "../lib/dates";

import type { Exercise, MovementPattern } from "./exercise";
import { progressExercise, progressRuns, type SessionLogData } from "./progression";
import {
  BASE_SLOTS,
  DAY_PATTERNS,
  DISTANCE_STEP_KM,
  EASY_SHORT_SHARE_OF_LONG,
  EXTRA_SLOT,
  GOAL_DISTANCE_KM,
  MAIN_FOCUS_BODY_PARTS,
  MAIN_FOCUS_EXTRA_SETS,
  MIN_EASY_SHORT_KM,
  PATTERN_BODY_PART,
  PATTERN_FALLBACK,
  RUN_TYPES,
  STARTING_VOLUME,
  STRENGTH_TEMPLATES,
  TEMPLATE_BODY_PARTS,
  type Equipment,
  type Experience,
  type MainFocus,
  type RunType,
  type RunningGoal,
  type SessionsPerWeek,
  type StrengthTemplate,
  type Weekday,
} from "./plan-constants";

export type StrengthProfile = {
  focus: "strength";
  experience: Experience;
  sessionsPerWeek: SessionsPerWeek;
  mainFocus: MainFocus;
  equipment: Equipment;
};

export type RunningProfile = {
  focus: "running";
  experience: Experience;
  sessionsPerWeek: SessionsPerWeek;
  goal: RunningGoal;
  longestRunKm: number;
};

export type EngineProfile = StrengthProfile | RunningProfile;

export type PlannedExercise = {
  exerciseId: string;
  pattern: MovementPattern;
  sets: number;
  reps: number;
  bodyweight: boolean;
  /**
   * The load in kg. No load is set before the user has logged the exercise (R6); a new program
   * carries a logged load over for an exercise it keeps (R13), and only guides a new one (`guide`).
   */
  load: number | null;
  /**
   * Set by a new program (R13, Story 2.7b) on a new exercise with load: the exercise of the old
   * program with the same movement pattern, and the load last lifted in it. Shown as guidance only,
   * until the exercise is logged; it never sets `load` (R6) and no load is converted between
   * exercises. Missing on older rows and on every other exercise.
   */
  guide?: LoadGuide;
  /** Set while the session is reduced by R8 (Story 4.2): the full set count, copied to the next week. */
  fullSets?: number;
};

/** The old program's exercise a new exercise takes over for, and its last logged load (R13). */
export type LoadGuide = { exerciseId: string; loadKg: number };

export type StrengthSession = {
  kind: "strength";
  date: CalendarDate;
  weekday: Weekday;
  template: StrengthTemplate;
  exercises: PlannedExercise[];
};

export type RunSession = {
  kind: "run";
  date: CalendarDate;
  weekday: Weekday;
  runType: RunType;
  distanceKm: number;
  /** Set while the run is reduced by R8 (Story 4.2): the full distance, copied to the next week. */
  fullDistanceKm?: number;
};

export type PlannedSession = StrengthSession | RunSession;

export type WeekPlan = {
  weekStart: CalendarDate;
  sessions: PlannedSession[];
  /** Running only: the fast short run's fixed distance, set once (R7) and stored on the program. */
  fastShortRunKm: number | null;
};

export type FirstWeekInput = {
  profile: EngineProfile;
  exercises: readonly Exercise[];
  /** The day the program starts. Days before it are not planned. */
  programStart: CalendarDate;
  /** Today in Europe/Oslo. Days before it are not planned. */
  today: CalendarDate;
};

/** Rounds a distance down to the nearest 0.5 km. */
export function floorToStep(km: number): number {
  // Tiny epsilon: 0.3 * 10 style floating point errors must not lose a whole step.
  return Math.floor(km / DISTANCE_STEP_KM + 1e-9) * DISTANCE_STEP_KM;
}

/** First-week run distances (Appendix A, Starting volume). */
export function startingRunDistances(profile: RunningProfile) {
  const longKm = floorToStep(Math.min(profile.longestRunKm, GOAL_DISTANCE_KM[profile.goal]));
  const easyKm = Math.min(
    longKm,
    Math.max(MIN_EASY_SHORT_KM, floorToStep(longKm * EASY_SHORT_SHARE_OF_LONG)),
  );
  return { longKm, easyShortKm: easyKm, fastShortKm: easyKm };
}

/**
 * Generates the first week of a program: the sessions from `max(programStart, today)` to Sunday
 * in the week of `programStart`. Throws a RangeError if `today` is in another week.
 */
export function generateFirstWeek(input: FirstWeekInput): WeekPlan {
  const { profile, exercises, programStart, today } = input;
  const start = weekStart(programStart);
  if (weekStart(today) !== start) {
    throw new RangeError("today must be in the week of the program start");
  }
  const from = today > programStart ? today : programStart;
  const pattern = DAY_PATTERNS[profile.sessionsPerWeek];
  const dates = pattern.map((weekday) => addDays(start, weekday - 1));

  const sessions =
    profile.focus === "strength"
      ? strengthSessions(profile, exercises, dates)
      : runSessions(profile, dates);

  return {
    weekStart: start,
    sessions: sessions.filter((session) => session.date >= from),
    fastShortRunKm: profile.focus === "running" ? startingRunDistances(profile).fastShortKm : null,
  };
}

export type NextWeekInput = {
  /** The latest stored week of the program before `weekStart`, at its current version. */
  previous: WeekPlan;
  profile: EngineProfile;
  exercises: readonly Exercise[];
  /** The Monday of the week to build. */
  weekStart: CalendarDate;
  /** Running only: the fast short run's fixed distance stored on the program (R7). */
  fastShortRunKm: number | null;
  /** The program's finished logs in date order (Story 3.4): progression follows them. */
  logs: readonly SessionLogData[];
};

/**
 * Generates a later week of a program (FR4): every R9 day of the profile's pattern. Each session
 * copies the content of the previous week's session of the same template or run type: a strength
 * session the one at the same occurrence (the second `upper` copies the second `upper`) when it
 * still fits the profile, else another one of the template that does; a run the latest run of its
 * type. A session with nothing that fits gets the starting values. The logs then move loads, reps
 * and distances by R6, R7 and R12 (Story 3.4); without logs nothing changes. A Monday session that
 * trains a body part the previous Sunday trained is left out, so a new session count never breaks
 * R3 across the week boundary (code review Epic 2).
 */
export function generateNextWeek(input: NextWeekInput): WeekPlan {
  const { previous, profile, exercises, fastShortRunKm } = input;
  const start = weekStart(input.weekStart);
  const dates = DAY_PATTERNS[profile.sessionsPerWeek].map((weekday) => addDays(start, weekday - 1));

  if (profile.focus === "strength") {
    const fresh = strengthSessions(profile, exercises, dates);
    const earlier = previous.sessions.filter((s): s is StrengthSession => s.kind === "strength");
    // A session copies only when its exercises are all still allowed where the user trains (R5),
    // and it has the slots and sets the current profile plans (FR3): content made before a change
    // of experience or main focus, or the other arm exercise, is not copied.
    const fits = (match: StrengthSession, session: StrengthSession) =>
      match.exercises.every((planned) =>
        candidates(exercises, planned.pattern, profile.equipment).some(
          (e) => e.id === planned.exerciseId,
        ),
      ) && sameSlots(match.exercises.map(fullExercise), session.exercises);
    const seen = new Map<StrengthTemplate, number>();
    const sessions = fresh.map((session) => {
      const occurrence = seen.get(session.template) ?? 0;
      seen.set(session.template, occurrence + 1);
      const sameTemplate = earlier.filter((s) => s.template === session.template);
      const atOccurrence = sameTemplate[occurrence];
      const match =
        atOccurrence && fits(atOccurrence, session)
          ? atOccurrence
          : sameTemplate.find((s) => fits(s, session));
      // An R8 reduction is not carried forward: the next week copies the full set count.
      const base = match ? match.exercises.map(fullExercise) : session.exercises;
      // R6 and R12 from the logs; without logs the values are the previous week's (Story 3.4).
      const progressed = base.map((e) => {
        const next = progressExercise(
          { exerciseId: e.exerciseId, load: e.load, reps: e.reps, bodyweight: e.bodyweight },
          input.logs,
          start,
        );
        return { ...e, load: next.load, reps: next.reps };
      });
      return { ...session, exercises: progressed };
    });
    const sunday = earlier.find((s) => s.date === addDays(start, -1));
    return {
      weekStart: start,
      sessions: sessions.filter((s) => !(s.date === start && sunday && sharesBodyPart(sunday, s))),
      fastShortRunKm: null,
    };
  }

  const fixedFastKm = fastShortRunKm ?? startingRunDistances(profile).fastShortKm;
  const earlierRuns = previous.sessions.filter((s): s is RunSession => s.kind === "run");
  const copied = runSessions(profile, dates).map((run) => {
    if (run.runType === "fast_short") return { ...run, distanceKm: fixedFastKm };
    // The latest run of the type: after a change of the longest run in the middle of the previous
    // week, it is the one planned from the current profile.
    const match = earlierRuns.findLast((r) => r.runType === run.runType);
    return match ? { ...run, distanceKm: match.fullDistanceKm ?? match.distanceKm } : run;
  });
  // R7 and R12 from the logs, per run type (Story 3.4).
  const progressed = progressRuns(
    copied.map((run) => ({ runType: run.runType, distanceKm: run.distanceKm })),
    input.logs,
    start,
    profile.longestRunKm,
  );
  const sessions = copied.map((run, index) => ({
    ...run,
    distanceKm: progressed[index].distanceKm,
  }));
  return { weekStart: start, sessions, fastShortRunKm: fixedFastKm };
}

/** A logged load as plain data; Epic 3 derives these from the session logs. */
export type ExerciseLoad = { exerciseId: string; loadKg: number };

export type RenewedWeekInput = {
  profile: StrengthProfile;
  exercises: readonly Exercise[];
  /** The exercises of the old program's latest week. */
  previousExerciseIds: readonly string[];
  /** The latest logged load per exercise (`latestLoads`): kept exercises and guidance use it. */
  loads: readonly ExerciseLoad[];
  /** The new program's start, today in Europe/Oslo. */
  programStart: CalendarDate;
  today: CalendarDate;
};

/**
 * The first week of a new strength program after 8 weeks (R13): the same focus and session count,
 * a new exercise in each slot where the library has one the old program did not use, and the old
 * exercise where it has none. A kept exercise brings its logged load along. A new exercise with
 * load starts without one (R6), but gets a `guide`: the first exercise in `previousExerciseIds`
 * with the same movement pattern and a logged load, with that load (Story 2.7b).
 */
export function generateRenewedWeek(input: RenewedWeekInput): WeekPlan {
  const { profile, exercises, programStart, today } = input;
  const start = weekStart(programStart);
  if (weekStart(today) !== start) {
    throw new RangeError("today must be in the week of the program start");
  }
  const from = today > programStart ? today : programStart;
  const dates = DAY_PATTERNS[profile.sessionsPerWeek].map((weekday) => addDays(start, weekday - 1));
  const avoid = new Set(input.previousExerciseIds);
  const loads = new Map(input.loads.map((l) => [l.exerciseId, l.loadKg]));
  const patternOf = new Map(exercises.map((e) => [e.id, e.pattern]));
  const guideFor = (pattern: MovementPattern): LoadGuide | undefined => {
    for (const old of input.previousExerciseIds) {
      const loadKg = loads.get(old);
      if (patternOf.get(old) === pattern && loadKg !== undefined)
        return { exerciseId: old, loadKg };
    }
    return undefined;
  };
  const sessions = strengthSessions(profile, exercises, dates, avoid).map((session) => ({
    ...session,
    exercises: session.exercises.map((e) => {
      const load = loads.get(e.exerciseId) ?? null;
      const guide =
        load === null && !e.bodyweight && !avoid.has(e.exerciseId)
          ? guideFor(e.pattern)
          : undefined;
      return guide ? { ...e, load, guide } : { ...e, load };
    }),
  }));
  return {
    weekStart: start,
    sessions: sessions.filter((session) => session.date >= from),
    fastShortRunKm: null,
  };
}

export type ReplanInput = {
  /** The current version of the week that contains today. */
  current: WeekPlan;
  /** The new profile. */
  profile: EngineProfile;
  /** The profile the week was made from: its session count is preferred when the days allow two. */
  previousSessionsPerWeek: SessionsPerWeek;
  exercises: readonly Exercise[];
  /** The program's start date; days before it are not part of the week. */
  programStart: CalendarDate;
  /** Today in Europe/Oslo, in the week of `current`. Sessions before it are kept. */
  today: CalendarDate;
  /** Running only: the fast short run's fixed distance stored on the program (R7). */
  fastShortRunKm: number | null;
  /**
   * Dates from today on whose session has a log, in progress or finished. Those sessions are kept
   * as they are (AD-8), and the new content gets no session on those days.
   */
  loggedDates?: readonly CalendarDate[];
};

/**
 * The session count a stored week was made with: the R9 pattern whose days from `from` on, and
 * whose templates or run types, match the week. `preferred` wins a tie, and is the answer when no
 * pattern matches.
 */
export function inferSessionsPerWeek(
  week: WeekPlan,
  from: CalendarDate,
  preferred: SessionsPerWeek,
): SessionsPerWeek {
  const sessions = [...week.sessions].sort((a, b) => a.date.localeCompare(b.date));
  const counts = Object.keys(DAY_PATTERNS).map(Number) as SessionsPerWeek[];
  const matching = counts.filter((count) => {
    const days = DAY_PATTERNS[count].map((weekday, index) => ({
      date: addDays(week.weekStart, weekday - 1),
      index,
    }));
    const planned = days.filter((day) => day.date >= from);
    if (planned.length !== sessions.length) return false;
    return planned.every((day, i) => {
      const session = sessions[i];
      if (session.date !== day.date) return false;
      return session.kind === "strength"
        ? STRENGTH_TEMPLATES[count][day.index] === session.template
        : RUN_TYPES[count][day.index] === session.runType;
    });
  });
  if (matching.includes(preferred) || matching.length === 0) return preferred;
  return matching[0];
}

/**
 * Plans the rest of the current week again after a profile change that keeps the program (FR3,
 * AD-7). Sessions before today, and logged sessions from today (AD-8), are kept as they are. The
 * other sessions from today get the starting content of the new profile, on the days of the session
 * count the week already has: a new count applies from next Monday, so past and new days never
 * break R2 or R3 (decision 2026-11-28).
 */
export function replanWeek(input: ReplanInput): WeekPlan {
  const { current, profile, exercises, programStart, today, fastShortRunKm } = input;
  const start = weekStart(current.weekStart);
  if (weekStart(today) !== start) {
    throw new RangeError("today must be in the week being replanned");
  }
  const from = programStart > start ? programStart : start;
  const count = inferSessionsPerWeek(current, from, input.previousSessionsPerWeek);
  const fresh = generateFirstWeek({
    profile: { ...profile, sessionsPerWeek: count },
    exercises,
    programStart: from,
    today,
  });
  const fixedFastKm =
    profile.focus === "running"
      ? (fastShortRunKm ?? startingRunDistances(profile).fastShortKm)
      : null;
  const later = fresh.sessions.map((session) =>
    session.kind === "run" && session.runType === "fast_short" && fixedFastKm !== null
      ? { ...session, distanceKm: fixedFastKm }
      : session,
  );
  const logged = new Set(input.loggedDates ?? []);
  const kept = current.sessions.filter(
    (session) => session.date < today || logged.has(session.date),
  );
  const keptDates = new Set(kept.map((session) => session.date));
  return {
    weekStart: start,
    sessions: [...kept, ...later.filter((session) => !keptDates.has(session.date))].sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    fastShortRunKm: fixedFastKm,
  };
}

/** A day whose session differs between two versions of a week; null is no session that day. */
export type DayChange = {
  date: CalendarDate;
  before: PlannedSession | null;
  after: PlannedSession | null;
};

/** The days whose session differs between `before` and `after`, in date order. */
export function changedDays(before: WeekPlan, after: WeekPlan): DayChange[] {
  const dates = [...new Set([...before.sessions, ...after.sessions].map((s) => s.date))].sort();
  const changes: DayChange[] = [];
  for (const date of dates) {
    const a = before.sessions.find((s) => s.date === date) ?? null;
    const b = after.sessions.find((s) => s.date === date) ?? null;
    if (canonical(a) !== canonical(b)) changes.push({ date, before: a, after: b });
  }
  return changes;
}

/** JSON with sorted keys, so a session read back from the database compares equal to a new one. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

function weekdayOf(date: CalendarDate): Weekday {
  return isoWeekday(date) as Weekday;
}

function runSessions(profile: RunningProfile, dates: readonly CalendarDate[]): RunSession[] {
  const { longKm, easyShortKm, fastShortKm } = startingRunDistances(profile);
  const distance: Record<RunType, number> = {
    long: longKm,
    easy_short: easyShortKm,
    fast_short: fastShortKm,
  };
  return RUN_TYPES[profile.sessionsPerWeek].map((runType, index) => ({
    kind: "run",
    date: dates[index],
    weekday: weekdayOf(dates[index]),
    runType,
    distanceKm: distance[runType],
  }));
}

function strengthSessions(
  profile: StrengthProfile,
  library: readonly Exercise[],
  dates: readonly CalendarDate[],
  avoid: ReadonlySet<string> = new Set(),
): StrengthSession[] {
  const templates = STRENGTH_TEMPLATES[profile.sessionsPerWeek];
  let upperSessions = 0;
  return templates.map((template, index) => {
    // Biceps and triceps alternate between upper sessions; every other slot is fixed per template.
    const arm: MovementPattern = upperSessions % 2 === 0 ? "biceps" : "triceps";
    if (template === "upper") upperSessions += 1;
    return {
      kind: "strength",
      date: dates[index],
      weekday: weekdayOf(dates[index]),
      template,
      exercises: fillSlots(profile, library, template, arm, avoid),
    };
  });
}

/** The slots of a session: base slots, plus the extra slot for experienced users. */
function slotsFor(
  profile: StrengthProfile,
  template: StrengthTemplate,
  arm: MovementPattern,
): MovementPattern[] {
  const slots = [...BASE_SLOTS[template]];
  if (profile.experience === "experienced") {
    const extra = EXTRA_SLOT[template];
    if (extra === "alternating-arm") slots.push(arm);
    else if (typeof extra === "string") slots.push(extra);
    else slots.push(extra[profile.mainFocus]);
  }
  return slots;
}

/** Exercises for one pattern where the user trains: `gym` ones first for the gym, then `both`. */
export function candidates(
  library: readonly Exercise[],
  pattern: MovementPattern,
  equipment: Equipment,
): Exercise[] {
  const matching = library.filter((e) => e.pattern === pattern);
  const both = matching.filter((e) => e.location === "both");
  if (equipment === "home") return both;
  return [...matching.filter((e) => e.location === "gym"), ...both];
}

function fillSlots(
  profile: StrengthProfile,
  library: readonly Exercise[],
  template: StrengthTemplate,
  arm: MovementPattern,
  avoid: ReadonlySet<string>,
): PlannedExercise[] {
  const volume = STARTING_VOLUME[profile.experience];
  const focusParts = MAIN_FOCUS_BODY_PARTS[profile.mainFocus];
  const chosen: PlannedExercise[] = [];

  for (const slot of slotsFor(profile, template, arm)) {
    // No exercise for the pattern (for example calf at home): use the fallback pattern, else skip.
    const patterns = [slot, PATTERN_FALLBACK[slot]].filter((p): p is MovementPattern => !!p);
    let exercise: Exercise | undefined;
    for (const pattern of patterns) {
      const options = candidates(library, pattern, profile.equipment).filter(
        (e) => !chosen.some((c) => c.exerciseId === e.id),
      );
      // A new program prefers an exercise the old one did not use, and keeps it if there is none.
      exercise = options.find((e) => !avoid.has(e.id)) ?? options[0];
      if (exercise) break;
    }
    if (!exercise) continue;

    const bodyPart = PATTERN_BODY_PART[exercise.pattern];
    const extraSet = bodyPart !== null && focusParts.includes(bodyPart) ? MAIN_FOCUS_EXTRA_SETS : 0;
    chosen.push({
      exerciseId: exercise.id,
      pattern: exercise.pattern,
      sets: volume.sets + extraSet,
      reps: exercise.bodyweight ? volume.repsBodyweight : volume.repsWithLoad,
      bodyweight: exercise.bodyweight,
      load: null,
    });
  }
  return chosen;
}

/**
 * Whether two sessions have the same slots: as many exercises, each with the same set count and the
 * same movement pattern or its fallback (a coach swap to a home exercise may use the fallback).
 */
function sameSlots(a: readonly PlannedExercise[], b: readonly PlannedExercise[]): boolean {
  return (
    a.length === b.length &&
    a.every((x, i) => {
      const y = b[i];
      const samePattern =
        x.pattern === y.pattern ||
        PATTERN_FALLBACK[x.pattern] === y.pattern ||
        PATTERN_FALLBACK[y.pattern] === x.pattern;
      return samePattern && x.sets === y.sets;
    })
  );
}

/** Whether two strength sessions train a body part in common (R3). */
function sharesBodyPart(a: StrengthSession, b: StrengthSession): boolean {
  return TEMPLATE_BODY_PARTS[a.template].some((p) => TEMPLATE_BODY_PARTS[b.template].includes(p));
}

/** A planned exercise at its full set count, without the R8 marker (Story 4.2). */
function fullExercise(exercise: PlannedExercise): PlannedExercise {
  const { fullSets, ...rest } = exercise;
  return { ...rest, sets: fullSets ?? rest.sets };
}
