// Public surface of the `logging` slice (AD-1). Other code imports this slice only through this file.
// Owns session, set and run logs (AD-3, AD-8). Story 3.1 adds strength logging, 3.2 runs, 3.3 finishing.
// Every function takes the user id as its first argument and enforces its own rules.

import "server-only";

export { ExerciseLogger } from "./components/exercise-logger";
export { FinishForm } from "./components/finish-form";
export { FinishedPopup } from "./components/finished-popup";
export { HistoryDetailView, HistoryList } from "./components/history-view";
export { RunLogger } from "./components/run-logger";
export { SessionOverview } from "./components/session-overview";
export { finishSession, getFinishContext, getFinishedSlotIds, getLoggedSlotIds } from "./finish";
export { getFinishedLogs } from "./history";
export { getHistory, getHistoryDetail } from "./journal";
export type { HistoryDetail, HistoryEntry } from "./journal";
export type { FinishedLog } from "./history";
export { getActiveSlotId, getLoggingSession, logSet, logSets, removeSet } from "./log";
export type { LoggingSession } from "./log";
export { goalText } from "./popup";
export { startingValues } from "./progress";
export { pickQuote } from "./quotes";
export { getRunSession, saveRun } from "./run";
export { getFinishedSummary } from "./summary";
export type { FinishedSummary } from "./summary";
export type { RunSession } from "./run";
