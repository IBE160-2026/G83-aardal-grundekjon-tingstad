// Pure helpers for showing a plan week (Story 2.3): Norwegian names, the day list, the counter
// and «Neste økt». No database and no clock: the caller passes today's date.

import type { DayChange, PlannedExercise, PlannedSession } from "@/shared/engine/plan";
import { PROGRAM_WEEKS } from "@/shared/engine/plan-constants";
import { addDays, isoWeekday, programWeek, type CalendarDate } from "@/shared/lib/dates";

export type SessionView = {
  slotId: string;
  date: CalendarDate;
  weekday: number;
  kind: "strength" | "run";
  /** The strength template or the run type. */
  nameKey: string;
  distanceKm: number | null;
};

export type DayView =
  | { type: "session"; date: CalendarDate; today: boolean; session: SessionView }
  | { type: "rest"; date: CalendarDate; today: boolean };

export const DAY_NAMES = [
  "Mandag",
  "Tirsdag",
  "Onsdag",
  "Torsdag",
  "Fredag",
  "Lørdag",
  "Søndag",
] as const;

const SESSION_NAMES: Record<string, string> = {
  full_body: "Fullkropp",
  upper: "Overkropp",
  lower: "Underkropp",
  push: "Push",
  pull: "Pull",
  legs: "Bein",
  easy_short: "Rolig kortløp",
  fast_short: "Rask kortløp",
  long: "Langtur",
};

/** One supportive line per kind of training under «Hviledag» (Appendix B, profile B). */
export const REST_LINES = {
  strength: "Hvile gir musklene tid til å bli sterkere.",
  running: "Hvile gjør at kroppen tåler neste løpetur bedre.",
} as const;

/** The new-week banner's text (EXPERIENCE.md, Story 2.5). */
export const NEW_WEEK_BANNER =
  "Ny uke, dette blir bra! Si ifra til coachen dersom dagene ikke passer eller du vil gjøre andre justeringer.";

export function dayName(date: CalendarDate): string {
  return DAY_NAMES[isoWeekday(date) - 1];
}

export function sessionName(nameKey: string): string {
  return SESSION_NAMES[nameKey] ?? nameKey;
}

/** A distance in km with one decimal and a decimal comma: 7.5 → «7,5 km». */
export function distanceText(km: number): string {
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/** The week's days from `from` (the program start) to Sunday, each with its session or rest. */
export function buildDays(
  weekStart: CalendarDate,
  from: CalendarDate,
  today: CalendarDate,
  sessions: readonly SessionView[],
): DayView[] {
  const days: DayView[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    if (date < from) continue;
    const session = sessions.find((s) => s.date === date);
    days.push(
      session
        ? { type: "session", date, today: date === today, session }
        : { type: "rest", date, today: date === today },
    );
  }
  return days;
}

/** Shown when no session is left in the first week, for example a start late in the week. */
export const NO_SESSIONS_LEFT = "Ingen økter igjen denne uka. Ukeplanen din kommer mandag.";

/** The counter text: X stays 0 until logging exists (Epic 3). */
export function progressText(done: number, total: number): string {
  return `${done} av ${total} økter`;
}

/** The first session after today, or null when no session is left this week. */
export function nextSession(
  sessions: readonly SessionView[],
  today: CalendarDate,
): SessionView | null {
  const later = sessions.filter((s) => s.date > today).sort((a, b) => a.date.localeCompare(b.date));
  return later[0] ?? null;
}

/** «Neste økt: Fredag, Fullkropp». */
export function nextSessionText(session: SessionView): string {
  return `Neste økt: ${dayName(session.date)}, ${sessionName(session.nameKey)}`;
}

/** Shown in the confirmation dialog when the change leaves this week's plan as it is (Story 2.6). */
export const NO_PLAN_CHANGES = "Ingen endringer i planen denne uka.";
export const LATER_SESSION_COUNT = "Nytt antall økter gjelder fra neste uke.";

function sessionText(session: PlannedSession | null): string {
  if (!session) return "Hviledag";
  if (session.kind === "run") {
    return `${sessionName(session.runType)} ${distanceText(session.distanceKm)}`;
  }
  return sessionName(session.template);
}

function exerciseText(e: PlannedExercise | undefined, name: (id: string) => string): string {
  return e ? `${name(e.exerciseId)} ${e.sets} × ${e.reps}` : "—";
}

/**
 * The before → after lines for one changed day (UX F6: only what changes). A strength session that
 * keeps its template gets one line per changed exercise; anything else gets one line for the day.
 */
export function changeLines(change: DayChange, exerciseName: (id: string) => string): string[] {
  const day = dayName(change.date);
  const { before, after } = change;
  if (
    before?.kind === "strength" &&
    after?.kind === "strength" &&
    before.template === after.template
  ) {
    const lines: string[] = [];
    const count = Math.max(before.exercises.length, after.exercises.length);
    for (let i = 0; i < count; i++) {
      const was = exerciseText(before.exercises[i], exerciseName);
      const is = exerciseText(after.exercises[i], exerciseName);
      if (was !== is) lines.push(`${day}, ${sessionName(after.template)}: ${was} → ${is}`);
    }
    return lines;
  }
  return [`${day}: ${sessionText(before)} → ${sessionText(after)}`];
}

/** The week of a program in which the question is asked: the first week after 8 weeks (R13). */
export const RENEWAL_WEEK = PROGRAM_WEEKS + 1;

/** True in week 9 of a strength program; running has no time limit (R14). */
export function isRenewalWeek(focus: string, programStart: CalendarDate, now: Date): boolean {
  return focus === "strength" && programWeek(now, programStart) === RENEWAL_WEEK;
}

export const PROGRAM_CARD_TEXT = "8 uker unnagjort! Vil du ha et nytt program?";
