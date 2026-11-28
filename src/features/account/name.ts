import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/shared/db/client";
import { user } from "@/shared/db/schema";

/** The user's name for «Bra jobba, [navn]!» (Story 3.6), or null when none is known. */
export async function getDisplayName(userId: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  const name = row?.name?.trim();
  return name ? name : null;
}
