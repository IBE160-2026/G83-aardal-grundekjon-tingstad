import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getHistoryDetail, HistoryDetailView } from "@/features/logging/api";
import { requireUserId } from "@/shared/auth/session";
import { toOsloDate } from "@/shared/lib/dates";

export const metadata: Metadata = { title: "Øktdetalj – Flex PT" };

// Øktdetalj (Story 3.7): one finished session of the user, read-only.
export default async function HistoryDetailPage({
  params,
}: {
  params: Promise<{ slotId: string }>;
}) {
  const userId = await requireUserId();
  const { slotId } = await params;
  // Another user's, an unknown or an unfinished session: the same not-found page.
  const detail = await getHistoryDetail(userId, slotId, toOsloDate(new Date()));
  if (!detail) notFound();
  return <HistoryDetailView detail={detail} />;
}
