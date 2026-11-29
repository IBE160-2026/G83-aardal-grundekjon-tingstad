import "server-only";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { applyChanges, previewChanges, type Tx } from "@/features/plan/api";
import { getDb } from "@/shared/db/client";
import { changeProposal, coachMessage } from "@/shared/db/schema";
import { CHANGE_REASONS, type PlanChange } from "@/shared/engine/changes";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import {
  CHAT_MESSAGES,
  type ChatProposal,
  type ChatReply,
  type NewProposal,
  ruleBreakReply,
  storeReply,
  toMedical,
  toProposal,
} from "./chat";

// Approving and rejecting a proposal (Story 4.3, FR11, AD-7, AD-10, NFR9). Approval is one
// command: in one transaction it locks the proposal, asks `plan.api.applyChanges` to store the next
// version from the proposal's base, and sets the status. A repeat, a double click or a second tab
// waits for the lock and then sees the stored status, so it never makes a second version.

export type ProposalUpdate = {
  status: ChatProposal["status"];
  /** After an approval: today's session in the new version, for «Se dagens økt». */
  todaySlotId: string | null;
};

const idSchema = z.uuid();

export async function approveProposal(
  userId: string,
  proposalId: unknown,
  now: Date,
): Promise<ActionResult<ProposalUpdate>> {
  const id = idSchema.safeParse(proposalId);
  if (!id.success) return fail("not_found", CHAT_MESSAGES.failed);

  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(changeProposal)
      .where(and(eq(changeProposal.id, id.data), eq(changeProposal.userId, userId)))
      .for("update")
      .limit(1);
    if (!row || row.status === "discarded") return fail("not_found", CHAT_MESSAGES.failed);
    if (row.status !== "pending") {
      return ok({ status: row.status as ProposalUpdate["status"], todaySlotId: null });
    }

    const result =
      row.baseWeekId && row.baseVersion !== null
        ? await applyChanges(tx, userId, {
            changes: row.changes,
            base: { weekId: row.baseWeekId, version: row.baseVersion },
            lines: row.lines,
            now,
          })
        : ({ status: "stale" } as const);
    const status = result.status === "applied" ? "approved" : "stale";
    await tx
      .update(changeProposal)
      .set({ status })
      .where(and(eq(changeProposal.id, row.id), eq(changeProposal.userId, userId)));
    return ok({
      status,
      todaySlotId: result.status === "applied" ? result.todaySlotId : null,
    });
  });
}

/** Rejecting changes only a pending proposal; any other status is returned as it is. */
export async function rejectProposal(
  userId: string,
  proposalId: unknown,
): Promise<ActionResult<ProposalUpdate>> {
  const id = idSchema.safeParse(proposalId);
  if (!id.success) return fail("not_found", CHAT_MESSAGES.failed);

  const db = getDb();
  const [rejected] = await db
    .update(changeProposal)
    .set({ status: "rejected" })
    .where(
      and(
        eq(changeProposal.id, id.data),
        eq(changeProposal.userId, userId),
        eq(changeProposal.status, "pending"),
      ),
    )
    .returning({ id: changeProposal.id });
  if (rejected) return ok({ status: "rejected", todaySlotId: null });

  const [row] = await db
    .select({ status: changeProposal.status })
    .from(changeProposal)
    .where(and(eq(changeProposal.id, id.data), eq(changeProposal.userId, userId)))
    .limit(1);
  if (!row || row.status === "discarded") return fail("not_found", CHAT_MESSAGES.failed);
  return ok({ status: row.status as ProposalUpdate["status"], todaySlotId: null });
}

/** The reply to a swap offer (Story 4.4): «Nei» or «Ja, bytt», and the new bubble after «Ja». */
export type SwapAnswer = { answer: "yes" | "no"; reply: ChatReply | null };

const answerSchema = z.enum(["yes", "no"]);

/** The coach's reply above a swap proposal. */
export const SWAP_REPLY = "Greit! Her er et forslag:";

/**
 * Answers the swap offer after a medical reply, once (NFR9). «Nei» changes nothing. «Ja, bytt»
 * asks the engine for a swap-exercise proposal for the offered exercise and stores it as an
 * ordinary coach reply with a card (or the rule-break explanation), which the user approves or
 * rejects as in Story 4.3. A repeat returns the first answer and its reply.
 */
export async function answerSwapOffer(
  userId: string,
  input: { messageId: unknown; answer: unknown },
  now: Date,
): Promise<ActionResult<SwapAnswer>> {
  const messageId = idSchema.safeParse(input.messageId);
  const answer = answerSchema.safeParse(input.answer);
  if (!messageId.success || !answer.success) return fail("not_found", CHAT_MESSAGES.failed);

  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(coachMessage)
      .where(
        and(
          eq(coachMessage.id, messageId.data),
          eq(coachMessage.userId, userId),
          eq(coachMessage.kind, "medical"),
        ),
      )
      .for("update")
      .limit(1);
    if (!row?.swapExercise) return fail("not_found", CHAT_MESSAGES.failed);

    if (row.swapAnswer) {
      const [follow] = await tx
        .select()
        .from(coachMessage)
        .where(and(eq(coachMessage.userId, userId), eq(coachMessage.replyToId, row.id)))
        .limit(1);
      const proposal = follow ? await proposalFor(tx, userId, follow.id) : null;
      return ok({
        answer: row.swapAnswer as SwapAnswer["answer"],
        reply: follow ? replyOf(follow, proposal) : null,
      });
    }

    await tx
      .update(coachMessage)
      .set({ swapAnswer: answer.data })
      .where(and(eq(coachMessage.id, row.id), eq(coachMessage.userId, userId)));
    if (answer.data === "no") return ok({ answer: "no", reply: null });

    const changes: PlanChange[] = [{ type: "swap_exercise", exercise: row.swapExercise }];
    const preview = await previewChanges(userId, changes, now);
    const proposal: NewProposal =
      preview?.ok === true
        ? { status: "pending", changes, lines: preview.lines, base: preview.base }
        : {
            status: "discarded",
            changes,
            reason: preview && !preview.ok ? preview.reason : CHANGE_REASONS.nothing,
          };
    const content = proposal.status === "pending" ? SWAP_REPLY : ruleBreakReply(proposal.reason);
    return ok({ answer: "yes", reply: await storeReply(tx, userId, row.id, content, proposal) });
  });
}

async function proposalFor(tx: Tx, userId: string, messageId: string) {
  const [row] = await tx
    .select()
    .from(changeProposal)
    .where(and(eq(changeProposal.userId, userId), eq(changeProposal.messageId, messageId)))
    .limit(1);
  return toProposal(row ?? null);
}

function replyOf(row: typeof coachMessage.$inferSelect, proposal: ChatProposal | null): ChatReply {
  return {
    id: row.id,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
    proposal,
    medical: toMedical(row),
  };
}
