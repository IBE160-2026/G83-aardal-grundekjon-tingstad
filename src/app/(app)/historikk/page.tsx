import type { Metadata } from "next";

import { getHistory, HistoryList } from "@/features/logging/api";
import { requireUserId } from "@/shared/auth/session";
import { toOsloDate } from "@/shared/lib/dates";

export const metadata: Metadata = { title: "Historikk – Flex PT" };

// Historikk (Story 3.7, FR8): the user's finished sessions, newest first.
export default async function HistoryPage() {
  const userId = await requireUserId();
  // The clock is read here and passed down (AD-13).
  const entries = await getHistory(userId, toOsloDate(new Date()));
  return (
    <>
      <h1 className="text-display text-text">Historikk</h1>
      <HistoryList entries={entries} />
    </>
  );
}
