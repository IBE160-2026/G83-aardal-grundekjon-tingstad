import type { Metadata } from "next";

import { CoachChat, listMessages } from "@/features/coach/api";
import { getCurrentWeek } from "@/features/plan/api";
import { requireUserId } from "@/shared/auth/session";
import { toOsloDate } from "@/shared/lib/dates";

export const metadata: Metadata = { title: "Coach – Flex PT" };

// The Coach tab (Story 4.1): the stored chat and the free-text input. Today's session in the
// current plan is the target of «Se dagens økt» on an approved card (Story 4.3).
export default async function CoachPage() {
  const userId = await requireUserId();
  const now = new Date();
  const [messages, week] = await Promise.all([listMessages(userId), getCurrentWeek(userId, now)]);
  const today = toOsloDate(now);
  const todaySlotId = week?.sessions.find((session) => session.date === today)?.slotId ?? null;
  return (
    <>
      <h1 className="text-display text-text">Coach</h1>
      <CoachChat initialMessages={messages} todaySlotId={todaySlotId} />
    </>
  );
}
