"use server";

import { revalidatePath } from "next/cache";

import { getUserId, UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";
import { type ActionResult, fail } from "@/shared/lib/result";

import { LOG_MESSAGES, type LogSetResult, logSet, removeSet } from "./log";
import { RUN_LOG_MESSAGES, saveRun } from "./run";

// Server actions for logging a strength session (Story 3.1). The user id comes only from the
// session; the clock is read here and passed down (AD-13). A database or network error gives the
// save error, and the client keeps the values in the steppers.

export async function logSetAction(input: unknown): Promise<ActionResult<LogSetResult>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    const result = await logSet(userId, input, new Date());
    if (result.ok) revalidatePath("/okt", "layout");
    return result;
  } catch (error) {
    console.error("Logging a set failed", error);
    return fail("unexpected", LOG_MESSAGES.saveFailed);
  }
}

export async function removeSetAction(input: unknown): Promise<ActionResult<null>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    const result = await removeSet(userId, input, new Date());
    if (result.ok) revalidatePath("/okt", "layout");
    return result;
  } catch (error) {
    console.error("Removing a set failed", error);
    return fail("unexpected", LOG_MESSAGES.saveFailed);
  }
}

/** «Fullfør økt» in Løpelogg (Story 3.2): saves the run's distance and time. */
export async function saveRunAction(input: unknown): Promise<ActionResult<null>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    const result = await saveRun(userId, input, new Date());
    if (result.ok) revalidatePath("/okt", "layout");
    return result;
  } catch (error) {
    console.error("Saving a run failed", error);
    return fail("unexpected", RUN_LOG_MESSAGES.saveFailed);
  }
}
