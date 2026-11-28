import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getDisplayName } from "@/features/account/api";
import { FinishedPopup, getFinishedSummary, pickQuote } from "@/features/logging/api";
import {
  getCurrentWeek,
  isRunningGoalReached,
  nextSession,
  nextSessionText,
} from "@/features/plan/api";
import { getProfile } from "@/features/profile/api";
import { requireUserId } from "@/shared/auth/session";
import { GOAL_DISTANCE_KM } from "@/shared/engine/plan-constants";
import { toOsloDate } from "@/shared/lib/dates";

export const metadata: Metadata = { title: "Bra jobba – Flex PT" };

const NO_NEXT_SESSION = "Neste ukes plan kommer mandag.";

// The finished-session popup (Story 3.6, FR17): opened by «Fullfør» on the user's own session.
export default async function FinishedPage({
  params,
  searchParams,
}: {
  params: Promise<{ slotId: string }>;
  searchParams: Promise<{ mal?: string }>;
}) {
  const userId = await requireUserId();
  const { slotId } = await params;
  const { mal } = await searchParams;
  // The clock is read here and passed down (AD-13).
  const now = new Date();
  const summary = await getFinishedSummary(userId, slotId, now);
  // Not finished, or not the user's: back to the session screen.
  if (!summary) redirect(`/okt/${slotId}`);

  const [name, week, profile, reached] = await Promise.all([
    getDisplayName(userId),
    getCurrentWeek(userId, now),
    getProfile(userId),
    mal === "1" ? isRunningGoalReached(userId) : Promise.resolve(false),
  ]);
  const next = week ? nextSession(week.sessions, toOsloDate(now)) : null;
  const goalKm =
    reached && profile?.focus === "running"
      ? String(GOAL_DISTANCE_KM[profile.goal]).replace(".", ",")
      : null;

  return (
    <FinishedPopup
      heading={name ? `Bra jobba, ${name}!` : "Bra jobba!"}
      summary={summary.summary}
      message={summary.message}
      quote={pickQuote()}
      goal={
        goalKm
          ? `Du klarte ${goalKm} km! Vil du sette et nytt mål? Du finner det under Profil.`
          : null
      }
      next={next ? nextSessionText(next) : NO_NEXT_SESSION}
    />
  );
}
