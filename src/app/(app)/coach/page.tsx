import type { Metadata } from "next";

import { CoachChat, listMessages } from "@/features/coach/api";
import { requireUserId } from "@/shared/auth/session";

export const metadata: Metadata = { title: "Coach – Flex PT" };

// The Coach tab (Story 4.1): the stored chat and the free-text input.
export default async function CoachPage() {
  const userId = await requireUserId();
  const messages = await listMessages(userId);
  return (
    <>
      <h1 className="text-display text-text">Coach</h1>
      <CoachChat initialMessages={messages} />
    </>
  );
}
