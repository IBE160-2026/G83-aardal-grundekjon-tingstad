import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";

import { getDb } from "@/shared/db/client";
import { changeProposal, coachMessage } from "@/shared/db/schema";

import { type ChatMedical, type ChatProposal, toMedical, toProposal } from "./chat";

// The user's own chat (Story 4.1): the last 50 stored messages, oldest first, each coach reply
// with its proposal card when it has one (Story 4.2). Shown on the Coach tab only; the history is
// never sent to the model (AD-12).

export const CHAT_HISTORY_SIZE = 50;

export type ChatMessage = {
  id: string;
  role: "user" | "coach";
  content: string;
  /** For a user message: its request id, so a failed one can be sent again. */
  requestId: string | null;
  /** For a user message: `pending`, `answered` or `failed`. */
  status: "pending" | "answered" | "failed" | null;
  /** For a coach reply: its proposal card, or null. */
  proposal: ChatProposal | null;
  /** For a medical reply (Story 4.4): the swap offer and its answer, or null. */
  medical: ChatMedical | null;
};

export async function listMessages(userId: string): Promise<ChatMessage[]> {
  const rows = await getDb()
    .select({ message: coachMessage, proposal: changeProposal })
    .from(coachMessage)
    .leftJoin(
      changeProposal,
      and(eq(changeProposal.messageId, coachMessage.id), eq(changeProposal.userId, userId)),
    )
    .where(eq(coachMessage.userId, userId))
    // Newest first for the limit; on a tie the coach reply ("coach" < "user") counts as newer.
    .orderBy(desc(coachMessage.createdAt), asc(coachMessage.role))
    .limit(CHAT_HISTORY_SIZE);
  return rows.reverse().map(({ message, proposal }) => ({
    id: message.id,
    role: message.role as ChatMessage["role"],
    content: message.content,
    requestId: message.requestId,
    status: message.status as ChatMessage["status"],
    proposal: toProposal(proposal),
    medical: toMedical(message),
  }));
}
