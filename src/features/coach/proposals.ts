import "server-only";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { applyChanges } from "@/features/plan/api";
import { getDb } from "@/shared/db/client";
import { changeProposal } from "@/shared/db/schema";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import { CHAT_MESSAGES, type ChatProposal } from "./chat";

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
