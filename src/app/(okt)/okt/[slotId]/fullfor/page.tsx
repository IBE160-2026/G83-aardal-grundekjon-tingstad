import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { FinishForm, getFinishContext } from "@/features/logging/api";
import { requireUserId } from "@/shared/auth/session";

export const metadata: Metadata = { title: "Fullfør økt – Flex PT" };

export default async function FinishPage({ params }: { params: Promise<{ slotId: string }> }) {
  const userId = await requireUserId();
  const { slotId } = await params;
  // The clock is read here and passed down (AD-13).
  const context = await getFinishContext(userId, slotId, new Date());
  if (!context) notFound();
  // A finished or another day's session, or a run without saved values, goes back to its screen.
  if (!context.open || context.needsRun) redirect(`/okt/${slotId}`);
  return <FinishForm slotId={slotId} kind={context.session.kind === "run" ? "run" : "strength"} />;
}
