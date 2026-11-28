// Public surface of the `logging` slice (AD-1). Other code imports this slice only through this file.
// Owns session, set and run logs (AD-3, AD-8). Story 3.1 adds strength logging.
// Every function takes the user id as its first argument and enforces its own rules.

import "server-only";

export { ExerciseLogger } from "./components/exercise-logger";
export { SessionOverview } from "./components/session-overview";
export { getActiveSlotId, getLoggingSession } from "./log";
export type { LoggingSession } from "./log";
