// Public surface of the `plan` slice (AD-1). Other code imports this slice only through this file.
// Owns programs, plan weeks, versions and session slots (AD-3, AD-7, AD-8).
// Every function takes the user id as its first argument and enforces its own rules.

import "server-only";

export { chooseProgramAction, dismissWelcomeHintAction } from "./actions";
export { SessionDetailView } from "./components/session-view";
export { WeekView } from "./components/week-view";
export { isHintDismissed, WELCOME_HINT } from "./hints";
export { describeSlots } from "./describe";
export type { SlotDescription } from "./describe";
export { recordFinishedSession } from "./goal";
export { isRunningGoalReached, previousPace, previousRun } from "./history";
export { applyChanges, getExcludedDays, previewChanges, upcomingExercises } from "./changes";
export type { ApplyResult, ChangePreview, UpcomingExercise } from "./changes";
export { chooseRenewal } from "./renewal";
export type { RenewalAnswer } from "./renewal";
export { previewReplan, replanFromToday, startsNewProgram } from "./replan";
export type { ReplanPreview, ReplanResult } from "./replan";
export { nextSession, nextSessionText } from "./view";
export { dayName as sessionDayName, sessionName as sessionTitle } from "./view";
export { ensureCurrentWeek, getCurrentWeek, getSession } from "./week";
export type { CurrentWeek, SessionDetail, Tx } from "./week";
