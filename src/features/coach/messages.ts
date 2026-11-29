import "server-only";

import { asc, desc, eq } from "drizzle-orm";

import { getDb } from "@/shared/db/client";
import { coachMessage } from "@/shared/db/schema";

// The user's own chat (Story 4.1): the last 50 stored messages, oldest first. Shown on the Coach
// tab only; the history is never sent to the model (AD-12).

export const CHAT_HISTORY_SIZE = 50;

export type ChatMessage = {
  id: string;
  role: "user" | "coach";
  content: string;
  /** For a user message: its request id, so a failed one can be sent again. */
  requestId: string | null;
  /** For a user message: `pending`, `answered` or `failed`. */
  status: "pending" | "answered" | "failed" | null;
};

export async function listMessages(userId: string): Promise<ChatMessage[]> {
  const rows = await getDb()
    .select()
    .from(coachMessage)
    .where(eq(coachMessage.userId, userId))
    // Newest first for the limit; on a tie the coach reply ("coach" < "user") counts as newer.
    .orderBy(desc(coachMessage.createdAt), asc(coachMessage.role))
    .limit(CHAT_HISTORY_SIZE);
  return rows.reverse().map((row) => ({
    id: row.id,
    role: row.role as ChatMessage["role"],
    content: row.content,
    requestId: row.requestId,
    status: row.status as ChatMessage["status"],
  }));
}
