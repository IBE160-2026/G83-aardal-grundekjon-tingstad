import "server-only";

import { and, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";

import { coachDailyLimit, countCoachMessage } from "@/features/account/api";
import { previewChanges, type Tx, upcomingExercises } from "@/features/plan/api";
import type { CoachProvider } from "@/shared/coach-provider";
import { getDb } from "@/shared/db/client";
import { changeProposal, coachMessage } from "@/shared/db/schema";
import type { PlanChange } from "@/shared/engine/changes";
import { toOsloDate } from "@/shared/lib/dates";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import { buildCoachContext } from "./context";
import { classifyMedical, offeredExercise, R11_REPLY } from "./medical";
import { CHAT_MESSAGES, MAX_MESSAGE_LENGTH } from "./text";

// Sending one chat message (Story 4.1, FR9). The user message is stored first and claimed by
// exactly one request: a repeat of an answered request returns the stored reply, and only a
// failed message may be sent again («Prøv igjen», NFR9). A reply with plan changes becomes a
// proposal (Story 4.2): `pending` with a card when the engine accepts it, `discarded` with the
// explanation from code when it breaks a rule. The plan is never changed here (Story 4.3 approves).

export { CHAT_MESSAGES, MAX_MESSAGE_LENGTH };

/** The coach bubble for a proposal that breaks a rule (FR12, UX-DR24), with the reason from code. */
export function ruleBreakReply(reason: string): string {
  return `Det får jeg dessverre ikke til å passe. ${reason}. Vil du prøve noe annet? Planen din er som den var.`;
}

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

/** A proposal as the chat shows it; a discarded one has no card. */
export type ChatProposal = {
  id: string;
  status: "pending" | "approved" | "rejected" | "stale";
  lines: string[];
};

/** A medical reply (Story 4.4): the swap offer, if any, and its answer. */
export type ChatMedical = { swapExercise: string | null; answer: "yes" | "no" | null };

export type ChatReply = {
  id: string;
  content: string;
  createdAt: string;
  proposal: ChatProposal | null;
  medical: ChatMedical | null;
};

type ReplyRow = {
  id: string;
  content: string;
  createdAt: Date;
  kind: string;
  swapExercise: string | null;
  swapAnswer: string | null;
};

export type NewProposal =
  | {
      status: "pending";
      changes: PlanChange[];
      lines: string[];
      base: { weekId: string; version: number };
    }
  | { status: "discarded"; changes: PlanChange[]; reason: string };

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
  try {
    return await respond(userId, claimed, text, { provider, isDemo, now, limit });
  } catch (error) {
    // Any error after the claim leaves the message failed, so «Prøv igjen» can send it again.
    await markFailed(userId, claimed.id).catch(() => undefined);
    throw error;
  }
}

/** Answers a claimed message: the medical check, the limit, the provider and the engine. */
async function respond(
  userId: string,
  claimed: { id: string; retry: boolean },
  text: string,
  { provider, isDemo, now, limit }: Required<SendDeps>,
): Promise<ActionResult<ChatReply>> {
  const messageId = claimed.id;

  // Medical statements are caught in code before the limit and any provider (AD-11, R11): the
  // message is not counted, never sent anywhere, and the plan is unchanged.
  const medical = classifyMedical(text);
  if (medical.kind !== "none") {
    const swap = offeredExercise(medical, await upcomingExercises(userId, now));
    return answer(userId, messageId, R11_REPLY, undefined, swap);
  }

  // Demo users are never counted: they always get the Demo provider (AD-9). A request id is
  // counted once: «Prøv igjen» on a failed message does not use another place.
  if (!isDemo && !claimed.retry && !(await countCoachMessage(userId, toOsloDate(now), limit))) {
    return answer(userId, messageId, limitReply(limit));
  }

  const context = await buildCoachContext(userId, now);
  const result = context
    ? await provider.reply({ message: text, ...context })
    : ({ ok: false, reason: "invalid" } as const);
  if (!result.ok) {
    await markFailed(userId, messageId);
    return fail("coach_failed", CHAT_MESSAGES.failed);
  }
  // The model saw a medical condition: the whole result is dropped, with no swap offer (AD-11).
  if (result.medicalCondition) return answer(userId, messageId, R11_REPLY, undefined, null);
  if (result.changes.length === 0) return answer(userId, messageId, result.reply);

  // The engine checks the proposal against the rules on the current version (AD-10).
  const preview = await previewChanges(userId, result.changes, now);
  if (!preview) {
    await markFailed(userId, messageId);
    return fail("coach_failed", CHAT_MESSAGES.failed);
  }
  return preview.ok
    ? answer(userId, messageId, result.reply, {
        status: "pending",
        changes: result.changes,
        lines: preview.lines,
        base: preview.base,
      })
    : answer(userId, messageId, ruleBreakReply(preview.reason), {
        status: "discarded",
        changes: result.changes,
        reason: preview.reason,
      });
}

async function markFailed(userId: string, messageId: string) {
  await getDb()
    .update(coachMessage)
    .set({ status: "failed" })
    .where(and(eq(coachMessage.id, messageId), eq(coachMessage.userId, userId)));
}

type Claim =
  | { kind: "new"; id: string; retry: boolean }
  | { kind: "answered"; reply: ChatReply }
  | { kind: "busy" };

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
  if (created) return { kind: "new", id: created.id, retry: false };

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
  if (retry) return { kind: "new", id: retry.id, retry: true };

  const [stored] = await db
    .select({
      id: reply.id,
      content: reply.content,
      createdAt: reply.createdAt,
      kind: reply.kind,
      swapExercise: reply.swapExercise,
      swapAnswer: reply.swapAnswer,
    })
    .from(coachMessage)
    .innerJoin(reply, eq(reply.replyToId, coachMessage.id))
    .where(and(eq(coachMessage.userId, userId), eq(coachMessage.requestId, requestId)))
    .limit(1);
  if (!stored) return { kind: "busy" };
  return { kind: "answered", reply: toReply(stored, await proposalOf(userId, stored.id)) };
}

function toReply(row: ReplyRow, proposal: ChatProposal | null): ChatReply {
  return {
    id: row.id,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
    proposal,
    medical: toMedical(row),
  };
}

/** A stored coach message's medical part, or null for an ordinary reply. */
export function toMedical(row: {
  kind: string;
  swapExercise: string | null;
  swapAnswer: string | null;
}): ChatMedical | null {
  if (row.kind !== "medical") return null;
  return { swapExercise: row.swapExercise, answer: row.swapAnswer as ChatMedical["answer"] };
}

/** The card for a coach message's proposal, or null (no proposal, or a discarded one). */
async function proposalOf(userId: string, messageId: string): Promise<ChatProposal | null> {
  const [row] = await getDb()
    .select()
    .from(changeProposal)
    .where(and(eq(changeProposal.userId, userId), eq(changeProposal.messageId, messageId)))
    .limit(1);
  return toProposal(row ?? null);
}

/** A stored proposal as a card; a discarded one, or none, shows no card. */
export function toProposal(
  row: { id: string; status: string; lines: string[] } | null,
): ChatProposal | null {
  if (!row || row.status === "discarded") return null;
  return { id: row.id, status: row.status as ChatProposal["status"], lines: row.lines };
}

/**
 * Stores the coach's reply, with its proposal if any, and marks the user message answered, in one
 * transaction. `swapExercise` makes it a medical reply (Story 4.4): null is the fixed reply with
 * no offer, a name adds «Vil du bytte øvelse?» for that exercise.
 */
async function answer(
  userId: string,
  messageId: string,
  content: string,
  proposal?: NewProposal,
  swapExercise?: string | null,
): Promise<ActionResult<ChatReply>> {
  const reply = await getDb().transaction(async (tx) => {
    const stored = await storeReply(tx, userId, messageId, content, proposal, swapExercise);
    await tx
      .update(coachMessage)
      .set({ status: "answered" })
      .where(and(eq(coachMessage.id, messageId), eq(coachMessage.userId, userId)));
    return stored;
  });
  return ok(reply);
}

/** Inserts a coach reply to `replyToId`, with its proposal or medical part, in the transaction. */
export async function storeReply(
  tx: Tx,
  userId: string,
  replyToId: string,
  content: string,
  proposal?: NewProposal,
  swapExercise?: string | null,
): Promise<ChatReply> {
  const medical = swapExercise !== undefined;
  const [created] = await tx
    .insert(coachMessage)
    .values({
      userId,
      role: "coach",
      content,
      replyToId,
      kind: medical ? "medical" : "text",
      swapExercise: medical ? swapExercise : null,
    })
    .returning();
  let stored: ChatProposal | null = null;
  if (proposal) {
    const [saved] = await tx
      .insert(changeProposal)
      .values(
        proposal.status === "pending"
          ? {
              userId,
              messageId: created.id,
              status: "pending",
              changes: proposal.changes,
              lines: proposal.lines,
              baseWeekId: proposal.base.weekId,
              baseVersion: proposal.base.version,
            }
          : {
              userId,
              messageId: created.id,
              status: "discarded",
              changes: proposal.changes,
              lines: [],
              reason: proposal.reason,
            },
      )
      .returning();
    stored = toProposal(saved);
  }
  return toReply(created, stored);
}
