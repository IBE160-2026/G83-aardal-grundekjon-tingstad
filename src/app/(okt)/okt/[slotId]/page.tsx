import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getLoggingSession, SessionOverview } from "@/features/logging/api";
import { getSession, sessionDayName, sessionTitle } from "@/features/plan/api";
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
  // Only today's strength session is logged here; anything else opens the plan's session page.
  if (planned.kind !== "strength" || planned.date !== toOsloDate(now)) redirect(`/uke/${slotId}`);
  const session = await getLoggingSession(userId, slotId, now);
  if (!session) notFound();
  return (
    <>
      <div>
        <Link
          href="/uke"
          className="inline-flex min-h-tap-min items-center rounded-sm px-2 -ml-2 text-label text-primary underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span aria-hidden="true">‹&nbsp;</span>Uke
        </Link>
      </div>
      <SessionOverview
        slotId={slotId}
        title={sessionTitle(planned.nameKey)}
        day={sessionDayName(planned.date)}
        session={session}
      />
    </>
  );
}
