import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import {
  getLoggingSession,
  getRunSession,
  RunLogger,
  SessionOverview,
} from "@/features/logging/api";
import { getSession, previousPace, sessionDayName, sessionTitle } from "@/features/plan/api";
import { requireUserId } from "@/shared/auth/session";
import { toOsloDate } from "@/shared/lib/dates";

export const metadata: Metadata = { title: "Økt – Flex PT" };

export default async function SessionOverviewPage({
  params,
}: {
  params: Promise<{ slotId: string }>;
}) {
  const userId = await requireUserId();
  const { slotId } = await params;
  // The clock is read here and passed down (AD-13).
  const now = new Date();
  const planned = await getSession(userId, slotId);
  if (!planned) notFound();
  // Only today's session is logged here; another day opens the plan's session page.
  if (planned.date !== toOsloDate(now)) redirect(`/uke/${slotId}`);
  const back = (
    <div>
      <Link
        href="/uke"
        className="inline-flex min-h-tap-min items-center rounded-sm px-2 -ml-2 text-label text-primary underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span aria-hidden="true">‹&nbsp;</span>Uke
      </Link>
    </div>
  );

  // A run: Løpelogg, one screen with distance and time (Story 3.2).
  if (planned.kind === "run") {
    const run = await getRunSession(userId, slotId, now);
    if (!run) notFound();
    const pace = await previousPace(
      userId,
      { slotId, date: planned.date, runType: planned.nameKey },
      toOsloDate(now),
    );
    return (
      <>
        {back}
        <div className="flex flex-col gap-1">
          <p className="text-label text-text-muted">{sessionDayName(planned.date)}</p>
          <h1 className="text-display text-text [overflow-wrap:anywhere]">
            {sessionTitle(planned.nameKey)}
          </h1>
        </div>
        <RunLogger
          slotId={slotId}
          runType={planned.nameKey}
          active={run.active}
          saved={run.saved}
          previousPace={pace}
        />
      </>
    );
  }

  // Strength: Øktoversikt with every exercise (Story 3.1).
  const session = await getLoggingSession(userId, slotId, now);
  if (!session) notFound();
  return (
    <>
      {back}
      <SessionOverview
        slotId={slotId}
        title={sessionTitle(planned.nameKey)}
        day={sessionDayName(planned.date)}
        session={session}
      />
    </>
  );
}
