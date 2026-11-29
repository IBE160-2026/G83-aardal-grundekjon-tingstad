// The coach chat (Story 4.1). `coach_message` is owned by the `coach` slice and `coach_usage` by
// the `account` slice (AD-3). Both carry the user id with ON DELETE CASCADE (FR16), and every
// query filters on it. Message contents are stored for the user's own chat, but never logged and
// never sent to the model as history (AD-12).

import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

/**
 * One chat message. A user message carries the client's request id (unique per user, so a
 * repeated request stores one row) and a status: `pending` while the coach answers, `answered`
 * with a reply, `failed` after an error, when «Prøv igjen» may send it again. A coach message
 * points to the user message it answers, at most one reply each.
 */
export const coachMessage = pgTable(
  "coach_message",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    requestId: uuid("request_id"),
    status: text("status"),
    replyToId: uuid("reply_to_id")
      .unique("coach_message_one_reply")
      .references((): AnyPgColumn => coachMessage.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("coach_message_one_per_request").on(table.userId, table.requestId),
    check("coach_message_role_valid", sql`${table.role} IN ('user', 'coach')`),
    check(
      "coach_message_status_valid",
      sql`${table.status} IS NULL OR ${table.status} IN ('pending', 'answered', 'failed')`,
    ),
    index("coach_message_user_created_idx").on(table.userId, table.createdAt),
  ],
);

/** Messages a user has sent to the coach per Europe/Oslo day (AD-9: the daily limit). */
export const coachUsage = pgTable(
  "coach_usage",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.day] }),
    check("coach_usage_count_valid", sql`${table.count} >= 0`),
  ],
);
