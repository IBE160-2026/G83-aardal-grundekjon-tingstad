import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ExerciseLogger, getLoggingSession } from "@/features/logging/api";
import { requireUserId } from "@/shared/auth/session";
import { toOsloDate } from "@/shared/lib/dates";

export const metadata: Metadata = { title: "Øvelse – Flex PT" };

export default async function ExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ slotId: string; exerciseId: string }>;
  searchParams: Promise<{ logget?: string }>;
}) {
  const userId = await requireUserId();
  const { slotId, exerciseId } = await params;
  const { logget } = await searchParams;
  const now = new Date();
  const session = await getLoggingSession(userId, slotId, now);
  if (!session) notFound();
  if (session.session.date !== toOsloDate(now)) redirect(`/uke/${slotId}`);
  const exercise = session.exercises.find((e) => e.exerciseId === exerciseId);
  if (!exercise) notFound();

  // Later sets start at the previous set's values. The first set starts at the recommended load,
  // else the load from last time, else empty (Story 3.5; decision 2026-11-28 for the empty case).
  const lastSet = exercise.logged.at(-1);
  const planned = session.session.exercises.find((e) => e.exerciseId === exerciseId);
  const recommended = planned?.load ?? null;
  // A new program's guidance (R13, Story 2.7b): shown only, never put in the load field.
  const guide = planned?.guide ?? null;
  const lastTime = session.previous[exerciseId] ?? null;
  const firstLoad = recommended ?? lastTime?.loadKg ?? null;
  const load = lastSet ? lastSet.loadKg : firstLoad;
  const initialLoad = load !== null ? String(load).replace(".", ",") : "";
  const initialReps = String(lastSet?.reps ?? exercise.reps);
  const announced = /^\d{1,2}$/.test(logget ?? "") ? `Sett ${logget} logget. Neste!` : null;

  return (
    <ExerciseLogger
      key={exerciseId}
      slotId={slotId}
      exercise={exercise}
      active={session.active}
      firstTime={session.firstTime.includes(exerciseId)}
      initialLoad={initialLoad}
      initialReps={initialReps}
      announced={announced}
      lastTime={lastTime}
      recommended={recommended}
      guide={guide}
    />
  );
}
