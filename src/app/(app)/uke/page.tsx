import type { Metadata } from "next";

import { getCurrentWeek, isHintDismissed, WeekView, WELCOME_HINT } from "@/features/plan/api";
import { requireUserId } from "@/shared/auth/session";

export const metadata: Metadata = { title: "Uke – Flex PT" };

export default async function WeekPage() {
  const userId = await requireUserId();
  // The clock is read here, not in the plan code, so the plan logic stays testable (AD-13).
  const week = await getCurrentWeek(userId, new Date());

  if (!week) {
    // Every week is made on the first visit in it (Story 2.5), so this is only a user without a
    // profile, who normally never gets here because onboarding comes first.
    return (
      <>
        <h1 className="text-display text-text">Uke</h1>
        <p className="text-body text-text-muted">
          Planen din kommer når du har svart på spørsmålene om treningen din.
        </p>
      </>
    );
  }

  const showWelcome = !(await isHintDismissed(userId, WELCOME_HINT));
  return (
    <>
      <h1 className="text-display text-text">Uke</h1>
      <WeekView week={week} showWelcome={showWelcome} />
    </>
  );
}
