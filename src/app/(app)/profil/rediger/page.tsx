import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getProfile, ProfileEditForm, toAnswers } from "@/features/profile/api";
import { requireUserId } from "@/shared/auth/session";
import { buttonClass } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Rediger profil – Flex PT" };

export default async function EditProfilePage() {
  const userId = await requireUserId();
  const profile = await getProfile(userId);
  // Without a profile there is nothing to edit; onboarding makes one.
  if (!profile) redirect("/onboarding");
  return (
    <>
      <div>
        <Link href="/profil" className={buttonClass("text", "-ml-2 inline-flex")}>
          <span aria-hidden="true">‹&nbsp;</span>Profil
        </Link>
      </div>
      <h1 className="text-display text-text">Rediger profil</h1>
      <ProfileEditForm initial={toAnswers(profile)} />
    </>
  );
}
