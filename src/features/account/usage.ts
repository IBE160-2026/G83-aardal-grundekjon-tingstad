import "server-only";

import { lt, sql } from "drizzle-orm";

import { getDb } from "@/shared/db/client";
import { coachUsage } from "@/shared/db/schema";
import type { CalendarDate } from "@/shared/lib/dates";

// The coach usage counter (AD-3, AD-9), owned by `account`: messages per user per Oslo day.

export const DEFAULT_COACH_DAILY_LIMIT = 20;

/** The configured daily limit (`COACH_DAILY_LIMIT`), or 20 when unset or not a positive integer. */
export function coachDailyLimit(): number {
  const value = Number(process.env.COACH_DAILY_LIMIT);
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_COACH_DAILY_LIMIT;
}

/**
 * Counts one coach message for the user on `day` and says whether it is within the limit. The
 * increment and the check are one statement, so two messages at the same time can never both
 * take the last place. A message over the limit is not counted.
 */
export async function countCoachMessage(
  userId: string,
  day: CalendarDate,
  limit: number,
): Promise<boolean> {
  const rows = await getDb()
    .insert(coachUsage)
    .values({ userId, day, count: 1 })
    .onConflictDoUpdate({
      target: [coachUsage.userId, coachUsage.day],
      set: { count: sql`${coachUsage.count} + 1` },
      setWhere: lt(coachUsage.count, limit),
    })
    .returning({ count: coachUsage.count });
  return rows.length > 0;
}
