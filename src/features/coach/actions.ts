"use server";

import { revalidatePath } from "next/cache";

import { getUserId, isDemoSession, UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";
import { getCoachProvider } from "@/shared/coach-provider";
import { type ActionResult, fail } from "@/shared/lib/result";

import { CHAT_MESSAGES, type ChatReply, sendMessage } from "./chat";
import {
  answerSwapOffer,
  approveProposal,
  type ProposalUpdate,
  rejectProposal,
  type SwapAnswer,
} from "./proposals";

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

/** «Godkjenn» (Story 4.3): stores the next plan version, or says the proposal is stale. */
export async function approveProposalAction(
  proposalId: unknown,
): Promise<ActionResult<ProposalUpdate>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    const result = await approveProposal(userId, proposalId, new Date());
    // Uke shows the new version the next time it opens.
    if (result.ok && result.data.status === "approved") revalidatePath("/uke", "layout");
    return result;
  } catch (error) {
    console.error("Approving a proposal failed", { name: (error as Error)?.name });
    return fail("unexpected", CHAT_MESSAGES.failed);
  }
}

/** «Avvis» (Story 4.3): the plan is unchanged. */
export async function rejectProposalAction(
  proposalId: unknown,
): Promise<ActionResult<ProposalUpdate>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    return await rejectProposal(userId, proposalId);
  } catch (error) {
    console.error("Rejecting a proposal failed", { name: (error as Error)?.name });
    return fail("unexpected", CHAT_MESSAGES.failed);
  }
}

/** «Nei» or «Ja, bytt» after the fixed medical reply (Story 4.4). */
export async function answerSwapOfferAction(input: {
  messageId: unknown;
  answer: unknown;
}): Promise<ActionResult<SwapAnswer>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    return await answerSwapOffer(userId, input, new Date());
  } catch (error) {
    console.error("Answering a swap offer failed", { name: (error as Error)?.name });
    return fail("unexpected", CHAT_MESSAGES.failed);
  }
}
