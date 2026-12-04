import "server-only";

import { previousRun } from "@/features/plan/api";
import { formatPace, MIN_COMPLETED_REPS, strengthStatus } from "@/shared/engine/logs";
import { motivationMessage } from "@/shared/engine/motivation";
import { toOsloDate } from "@/shared/lib/dates";

import { getFinishContext } from "./finish";
import { getLoggingSession } from "./log";
import { getRunSession } from "./run";
import { formatDuration, formatKm } from "./validation";

// What the finished-session popup says about a session (Story 3.6, FR17): a summary line and the
// motivational message that compares it with the previous session of the same type.

export type FinishedSummary = {
  kind: "strength" | "run";
  summary: string;
  message: string;
};

const STATUS_TEXT = {
  completed: "Fullført",
  partly_completed: "Delvis fullført",
  not_completed: "Ikke fullført",
} as const;

/**
 * The summary of a session the user finished with «Fullfør», or null when it is not theirs, not
 * finished, or finished by the midnight rule (Story 3.6, FR7): the popup is not shown then.
 */
export async function getFinishedSummary(
  userId: string,
  slotId: string,
  now: Date,
): Promise<FinishedSummary | null> {
  const context = await getFinishContext(userId, slotId, now);
  if (!context?.finished) return null;
  const { session } = context;

  if (session.kind === "run") {
    const run = await getRunSession(userId, slotId, now);
    if (!run?.saved) return null;
    const { distanceKm, durationSeconds } = run.saved;
    const previous = await previousRun(
      userId,
      { slotId, date: session.date, runType: session.nameKey },
      toOsloDate(now),
    );
    const pace = formatPace(durationSeconds, distanceKm);
    return {
      kind: "run",
      summary: [
        `${formatKm(distanceKm)} km`,
        formatDuration(durationSeconds),
        pace && `${pace} min/km`,
      ]
        .filter(Boolean)
        .join(" · "),
      message: motivationMessage({
        kind: "run",
        distanceKm,
        previousDistanceKm: previous?.distanceKm ?? null,
      }),
    };
  }

  const logged = await getLoggingSession(userId, slotId, now);
  if (!logged) return null;
  const sets = logged.exercises.flatMap((e) =>
    e.logged.map((s) => ({ exerciseId: e.exerciseId, setNumber: s.setNumber, reps: s.reps })),
  );
  const status = strengthStatus(session.exercises, sets);
  const doneSets = sets.filter((s) => s.reps >= MIN_COMPLETED_REPS).length;
  const exercises = logged.exercises.map((e) => {
    const withLoad = e.logged.filter((s) => s.loadKg !== null);
    return {
      name: e.name,
      loadKg: withLoad.at(-1)?.loadKg ?? null,
      previousLoadKg: logged.previous[e.exerciseId]?.loadKg ?? null,
    };
  });
  return {
    kind: "strength",
    summary: `${session.exercises.length} øvelser · ${doneSets} sett · ${STATUS_TEXT[status]}`,
    message: motivationMessage({
      kind: "strength",
      exercises,
      loggedBefore: Object.keys(logged.previous).length > 0,
    }),
  };
}
