import type { Metadata } from "next";
import Link from "next/link";

import { DeleteAccountButton, LogoutButton } from "@/features/account/api";
import { getProfile, getTheme, ProfileSummary, ThemePicker } from "@/features/profile/api";
import { requireUserId } from "@/shared/auth/session";
import { buttonClass } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Profil – Flex PT" };

export default async function ProfilePage() {
  const userId = await requireUserId();
  const [theme, profile] = await Promise.all([getTheme(), getProfile(userId)]);
  return (
    <>
      <h1 className="text-display text-text">Profil</h1>
      {profile ? (
        <>
          <ProfileSummary profile={profile} />
          <Link href="/profil/rediger" className={buttonClass("secondary")}>
            Rediger profil
          </Link>
        </>
      ) : null}
      <ThemePicker theme={theme} />
      <div className="flex-1" />
      <LogoutButton />
      <DeleteAccountButton />
    </>
  );
}
