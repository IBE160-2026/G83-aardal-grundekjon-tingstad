import "server-only";

import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { getProfile } from "@/features/profile/api";
import { getDb } from "@/shared/db/client";
import { planVersion, planWeek, program, versionSession } from "@/shared/db/schema";
import { generateRenewedWeek } from "@/shared/engine/plan";
import { latestLoads } from "@/shared/engine/progression";
import { type CalendarDate, toOsloDate, weekStart } from "@/shared/lib/dates";

import { programLogs } from "./history";
import { getExercises } from "./library";
import { startProgram } from "./replan";
import { isRenewalWeek } from "./view";
import { ensureCurrentWeek, toEngineProfile, type Tx } from "./week";

// The week-9 question of a strength program (Story 2.7, R13, AD-7). The answer is stored once on
// the program; «Ja, nytt program» starts a new program from today with new exercises where the
// library has alternatives.

export const renewalAnswerSchema = z.enum(["new", "continue"]);
export type RenewalAnswer = z.infer<typeof renewalAnswerSchema>;

export const RENEWAL_MESSAGES = {
  invalid: "Velg «Ja, nytt program» eller «Fortsett med dette».",
  unexpected: "Vi fikk ikke lagret valget. Prøv igjen om litt.",
} as const;

/**
 * The exercise ids of the program's week that contains today, at its current version, in date and
 * slot order. The order is fixed, because the first one in a pattern with a load guides a new
 * exercise (R13, Story 2.7b).
 */
async function currentExerciseIds(
  tx: Tx,
  userId: string,
  programId: string,
  today: CalendarDate,
): Promise<string[]> {
  const rows = await tx
    .select({ exercises: versionSession.exercises })
    .from(versionSession)
    .innerJoin(planVersion, eq(planVersion.id, versionSession.planVersionId))
    .innerJoin(
      planWeek,
      and(
        eq(planWeek.id, planVersion.planWeekId),
        eq(planWeek.currentVersion, planVersion.version),
      ),
    )
    .where(
      and(
        eq(versionSession.userId, userId),
        eq(planWeek.programId, programId),
        eq(planWeek.weekStart, weekStart(today)),
      ),
    )
    .orderBy(asc(versionSession.date), asc(versionSession.sessionSlotId));
  return rows.flatMap((row) => (row.exercises ?? []).map((e) => e.exerciseId));
}

/**
 * Stores the user's answer to the week-9 question. Only the current strength program in week 9
 * without an answer takes one; anything else, such as a second press or a second tab, changes
 * nothing (NFR9). Returns whether this call stored the answer.
 */
export async function chooseRenewal(
  userId: string,
  answer: RenewalAnswer,
  now: Date,
): Promise<boolean> {
  if (!(await ensureCurrentWeek(userId, now))) return false;
  const profile = await getProfile(userId);
  if (!profile || profile.focus !== "strength") return false;
  const today = toOsloDate(now);

  return getDb().transaction(async (tx) => {
    // Locking the program makes a second answer wait and then find the first one.
    const [current] = await tx
      .select()
      .from(program)
      .where(and(eq(program.userId, userId), eq(program.isCurrent, true)))
      .limit(1)
      .for("update");
    if (!current || current.renewalAnswer !== null) return false;
    if (!isRenewalWeek(current.focus, current.startedOn, now)) return false;

    const [stored] = await tx
      .update(program)
      .set({ renewalAnswer: answer })
      .where(
        and(eq(program.id, current.id), eq(program.userId, userId), isNull(program.renewalAnswer)),
      )
      .returning({ id: program.id });
    if (!stored || answer === "continue") return Boolean(stored);

    const engineProfile = toEngineProfile(profile);
    if (engineProfile.focus !== "strength") return false;
    const week = generateRenewedWeek({
      profile: engineProfile,
      exercises: getExercises(),
      previousExerciseIds: await currentExerciseIds(tx, userId, current.id, today),
      // The latest logged load per exercise: a kept exercise carries it over (R13, Story 3.4), and a
      // new one is guided by the old exercise of its pattern (Story 2.7b).
      loads: latestLoads(await programLogs(userId, current.id, today)),
      programStart: today,
      today,
    });
    await startProgram(tx, userId, current.id, profile, week, today);
    return true;
  });
}
