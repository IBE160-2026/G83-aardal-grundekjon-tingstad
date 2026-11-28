// Public surface of the `logging` slice (AD-1). Other code imports this slice only through this file.
// Owns session, set and run logs (AD-3, AD-8). Story 3.1 adds strength logging, 3.2 runs, 3.3 finishing.
// Every function takes the user id as its first argument and enforces its own rules.

import "server-only";

export { ExerciseLogger } from "./components/exercise-logger";
export { FinishForm } from "./components/finish-form";
export { RunLogger } from "./components/run-logger";
export { SessionOverview } from "./components/session-overview";
export { finishSession, getFinishContext, getFinishedSlotIds } from "./finish";
export { getFinishedLogs } from "./history";
export type { FinishedLog } from "./history";
export { getActiveSlotId, getLoggingSession, logSet, removeSet } from "./log";
export type { LoggingSession } from "./log";
export { getRunSession, saveRun } from "./run";
export type { RunSession } from "./run";
