"use server";

import { getUserId, isDemoSession, UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";
import { getCoachProvider } from "@/shared/coach-provider";
import { type ActionResult, fail } from "@/shared/lib/result";

import { CHAT_MESSAGES, type ChatReply, sendMessage } from "./chat";

// The chat's server action (Story 4.1). The user id and the demo flag come only from the session,
// and the clock is read here (AD-13). An unexpected error gives the error bubble; the log line
// holds no message contents (AD-12).

export async function sendCoachMessageAction(input: unknown): Promise<ActionResult<ChatReply>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    const isDemo = await isDemoSession();
    return await sendMessage(userId, input, {
      provider: getCoachProvider({ isDemo }),
      isDemo,
      now: new Date(),
    });
  } catch (error) {
    console.error("Sending a coach message failed", { name: (error as Error)?.name });
    return fail("unexpected", CHAT_MESSAGES.failed);
  }
}
