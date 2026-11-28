import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getProfile } from "@/features/profile/api";
import { isDemoSession, requireUserId } from "@/shared/auth/session";
import { DemoBadge } from "@/shared/ui/demo-badge";

// The layout while a session is logged (Story 3.1, UX-DR5): the same checks as the app shell,
// but no tab bar, so the logging screens have the whole height.
export default async function SessionLayout({ children }: { children: ReactNode }) {
  const userId = await requireUserId();
  if (!(await getProfile(userId))) redirect("/onboarding");
  const demo = await isDemoSession();
  return (
    <div className="flex min-h-dvh flex-col">
      {demo ? (
        <header className="mx-auto flex w-full max-w-content justify-end px-margin-screen pt-4">
          <DemoBadge />
        </header>
      ) : null}
      <main className="mx-auto flex w-full max-w-content flex-1 flex-col gap-gap-card px-margin-screen pt-6 pb-7">
        {children}
      </main>
    </div>
  );
}
