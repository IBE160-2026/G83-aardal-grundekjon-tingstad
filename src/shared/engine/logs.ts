// Session status from logs (Story 3.3, FR7, AD-2, AD-8, R14). Pure: the caller passes the logs and
// today's date. Nothing here reads a clock or a database.

import type { CalendarDate } from "../lib/dates";

import { GOAL_DISTANCE_KM, type RunningGoal } from "./plan-constants";

export type LogStatus = "in_progress" | "finished";
export type SessionStatus = "completed" | "partly_completed" | "not_completed";

/**
 * A session log left open counts as finished from midnight (Europe/Oslo) after the day it was
 * started (FR7). This is a read-time rule: no job writes it.
 */
export function effectiveLogStatus(
  log: { status: LogStatus; startedOn: CalendarDate },
  today: CalendarDate,
): LogStatus {
  if (log.status === "finished") return "finished";
  return log.startedOn < today ? "finished" : "in_progress";
}

/** A logged set counts as completed with at least 1 rep (FR7). */
export const MIN_COMPLETED_REPS = 1;

/**
 * The status of a strength session: every planned set completed, some, or none. A set beyond the
 * planned number is not counted twice.
 */
export function strengthStatus(
  planned: readonly { exerciseId: string; sets: number }[],
  sets: readonly { exerciseId: string; setNumber: number; reps: number }[],
): SessionStatus {
  const total = planned.reduce((sum, e) => sum + e.sets, 0);
  const done = planned.reduce(
    (sum, e) =>
      sum +
      Math.min(
        e.sets,
        sets.filter((s) => s.exerciseId === e.exerciseId && s.reps >= MIN_COMPLETED_REPS).length,
      ),
    0,
  );
  if (total > 0 && done >= total) return "completed";
  return done > 0 ? "partly_completed" : "not_completed";
}

/** A saved run is completed; no run is not completed (team decision 2026-11-28). */
export function runStatus(loggedKm: number | null): SessionStatus {
  return loggedKm !== null && loggedKm > 0 ? "completed" : "not_completed";
}

/** R14: the running goal is reached by a completed run of at least the goal distance. */
export function reachesRunningGoal(
  goal: RunningGoal,
  status: SessionStatus,
  distanceKm: number,
): boolean {
  return status === "completed" && distanceKm + 1e-9 >= GOAL_DISTANCE_KM[goal];
}

/**
 * Pace as min:sec per km, rounded to the nearest second (FR5, UX-DR16): 1865 s over 5.2 km is
 * «5:59». Shown only, never stored. Null when the distance is not above 0.
 */
export function formatPace(seconds: number, distanceKm: number): string | null {
  if (!(distanceKm > 0) || !(seconds > 0)) return null;
  const perKm = Math.round(seconds / distanceKm);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")}`;
}
