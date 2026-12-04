// The progress of a strength session being logged (Story 3.1, UX-DR17, UX-DR18). Pure: the
// caller passes the planned exercises and the logged sets.

export type PlannedExerciseView = {
  exerciseId: string;
  name: string;
  sets: number;
  reps: number;
  bodyweight: boolean;
};

export type LoggedSet = {
  exerciseId: string;
  setNumber: number;
  loadKg: number | null;
  reps: number;
};

export type ExerciseStatus = "not_started" | "in_progress" | "done";

export type ExerciseProgress = PlannedExerciseView & {
  logged: LoggedSet[];
  status: ExerciseStatus;
  /** The set to log next, or null when every planned set is logged. */
  nextSetNumber: number | null;
};

export function exerciseProgress(
  exercise: PlannedExerciseView,
  sets: readonly LoggedSet[],
): ExerciseProgress {
  const logged = sets
    .filter((s) => s.exerciseId === exercise.exerciseId)
    .sort((a, b) => a.setNumber - b.setNumber);
  const status: ExerciseStatus =
    logged.length === 0 ? "not_started" : logged.length >= exercise.sets ? "done" : "in_progress";
  return {
    ...exercise,
    logged,
    status,
    nextSetNumber: logged.length >= exercise.sets ? null : logged.length + 1,
  };
}

/**
 * The starting values of the exercise card's steppers (Story 3.5; decision 2026-11-28 for the
 * empty case). Once a set is logged, the next one starts at its values. Before that the load starts
 * at the recommended load, else the load from last time, else empty, and the reps at the planned
 * reps. The load has a decimal comma.
 */
export function startingValues(input: {
  lastSet: { loadKg: number | null; reps: number } | undefined;
  recommended: number | null;
  lastTimeLoad: number | null;
  plannedReps: number;
}): { load: string; reps: string } {
  const { lastSet, recommended, lastTimeLoad, plannedReps } = input;
  const load = lastSet ? lastSet.loadKg : (recommended ?? lastTimeLoad);
  return {
    load: load !== null ? String(load).replace(".", ",") : "",
    reps: String(lastSet?.reps ?? plannedReps),
  };
}

/** «○ Ikke startet», «◐ N av M sett» or «✓ Ferdig»: icon and text, never colour alone. */
export function statusText(progress: ExerciseProgress): { icon: string; text: string } {
  if (progress.status === "done") return { icon: "✓", text: "Ferdig" };
  if (progress.status === "in_progress") {
    return { icon: "◐", text: `${progress.logged.length} av ${progress.sets} sett` };
  }
  return { icon: "○", text: "Ikke startet" };
}

/**
 * Where to go after the last set of `current`: the next exercise in list order that is not done,
 * wrapping around, or null for the overview when every exercise is done.
 */
export function nextExerciseId(
  progress: readonly ExerciseProgress[],
  current: string,
): string | null {
  const start = progress.findIndex((p) => p.exerciseId === current);
  for (let step = 1; step <= progress.length; step++) {
    const candidate = progress[(start + step) % progress.length];
    if (candidate.status !== "done") return candidate.exerciseId;
  }
  return null;
}
