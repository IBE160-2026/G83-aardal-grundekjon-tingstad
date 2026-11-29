import "server-only";

import { and, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";

import { coachDailyLimit, countCoachMessage } from "@/features/account/api";
import type { CoachProvider } from "@/shared/coach-provider";
import { getDb } from "@/shared/db/client";
import { coachMessage } from "@/shared/db/schema";
import { toOsloDate } from "@/shared/lib/dates";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import { buildCoachContext } from "./context";

// Sending one chat message (Story 4.1, FR9). The user message is stored first and claimed by
// exactly one request: a repeat of an answered request returns the stored reply, and only a
// failed message may be sent again («Prøv igjen», NFR9). The plan is never changed here.

export const MAX_MESSAGE_LENGTH = 1000;

export const CHAT_MESSAGES = {
  empty: "Skriv en melding til coachen.",
  tooLong: `Meldingen kan ha maks ${MAX_MESSAGE_LENGTH} tegn.`,
  failed: "Noe gikk galt. Planen er uendret.",
  busy: "Coachen svarer allerede på denne meldingen.",
} as const;

/** The fixed reply over the daily limit (AD-9): no provider is called. */
export function limitReply(limit: number): string {
  return `Du har brukt dagens ${limit} meldinger til coachen. Prøv igjen i morgen.`;
}

export const sendSchema = z.object({
  requestId: z.uuid(),
  text: z
    .string()
    .trim()
    .min(1, CHAT_MESSAGES.empty)
    .max(MAX_MESSAGE_LENGTH, CHAT_MESSAGES.tooLong),
});

export type ChatReply = { id: string; content: string; createdAt: string };

export type SendDeps = { provider: CoachProvider; isDemo: boolean; now: Date; limit?: number };

/** The coach reply row, joined to the user message it answers. */
const reply = alias(coachMessage, "reply");

/** Stores the user's message, gets the coach's reply and stores it. */
export async function sendMessage(
  userId: string,
  input: unknown,
  { provider, isDemo, now, limit = coachDailyLimit() }: SendDeps,
): Promise<ActionResult<ChatReply>> {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) {
    const textError = parsed.error.issues.find((issue) => issue.path[0] === "text")?.message;
    return textError
      ? fail("invalid", textError, { text: textError })
      : fail("invalid", CHAT_MESSAGES.failed);
  }
  const { requestId, text } = parsed.data;

  const claimed = await claim(userId, requestId, text);
  if (claimed.kind === "answered") return ok(claimed.reply);
  if (claimed.kind === "busy") return fail("busy", CHAT_MESSAGES.busy);
  const messageId = claimed.id;

  // Demo users are never counted: they always get the Demo provider (AD-9).
  if (!isDemo && !(await countCoachMessage(userId, toOsloDate(now), limit))) {
    return answer(userId, messageId, limitReply(limit));
  }

  const context = await buildCoachContext(userId, now);
  const result = context
    ? await provider.reply({ message: text, ...context })
    : ({ ok: false, reason: "invalid" } as const);
  if (!result.ok) {
    await getDb()
      .update(coachMessage)
      .set({ status: "failed" })
      .where(and(eq(coachMessage.id, messageId), eq(coachMessage.userId, userId)));
    return fail("coach_failed", CHAT_MESSAGES.failed);
  }
  return answer(userId, messageId, result.reply);
}

type Claim =
  { kind: "new"; id: string } | { kind: "answered"; reply: ChatReply } | { kind: "busy" };

/**
 * Stores a new user message as `pending`, or takes over a `failed` one with the same request id.
 * An answered request gives its stored reply; one still `pending` is busy.
 */
async function claim(userId: string, requestId: string, text: string): Promise<Claim> {
  const db = getDb();
  const [created] = await db
    .insert(coachMessage)
    .values({ userId, role: "user", content: text, requestId, status: "pending" })
    .onConflictDoNothing({ target: [coachMessage.userId, coachMessage.requestId] })
    .returning({ id: coachMessage.id });
  if (created) return { kind: "new", id: created.id };

  const [retry] = await db
    .update(coachMessage)
    .set({ status: "pending" })
    .where(
      and(
        eq(coachMessage.userId, userId),
        eq(coachMessage.requestId, requestId),
        eq(coachMessage.status, "failed"),
      ),
    )
    .returning({ id: coachMessage.id });
  if (retry) return { kind: "new", id: retry.id };

  const [stored] = await db
    .select({ id: reply.id, content: reply.content, createdAt: reply.createdAt })
    .from(coachMessage)
    .innerJoin(reply, eq(reply.replyToId, coachMessage.id))
    .where(and(eq(coachMessage.userId, userId), eq(coachMessage.requestId, requestId)))
    .limit(1);
  return stored ? { kind: "answered", reply: toReply(stored) } : { kind: "busy" };
}

function toReply(row: { id: string; content: string; createdAt: Date }): ChatReply {
  return { id: row.id, content: row.content, createdAt: row.createdAt.toISOString() };
}

/** Stores the coach's reply and marks the user message answered, in one transaction. */
async function answer(
  userId: string,
  messageId: string,
  content: string,
): Promise<ActionResult<ChatReply>> {
  const row = await getDb().transaction(async (tx) => {
    const [created] = await tx
      .insert(coachMessage)
      .values({ userId, role: "coach", content, replyToId: messageId })
      .returning();
    await tx
      .update(coachMessage)
      .set({ status: "answered" })
      .where(and(eq(coachMessage.id, messageId), eq(coachMessage.userId, userId)));
    return created;
  });
  return ok(toReply(row));
}
