// The logging tables (Story 3.1), owned by the `logging` slice (AD-3, AD-8). Logs reference the
// session slot, never a plan version, so a new version never orphans a log. Every table carries
// the user id with ON DELETE CASCADE (FR16), and every query filters on it.

import { sql } from "drizzle-orm";
import {
  check,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { sessionSlot } from "./plan";

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** One log per planned session (slot): `in_progress` from the first logged set, then `finished`. */
export const sessionLog = pgTable(
  "session_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    sessionSlotId: uuid("session_slot_id")
      .notNull()
      .unique("session_log_one_per_slot")
      .references(() => sessionSlot.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("in_progress"),
    /** `easy`, `ok` or `hard`, chosen once when the session is finished (Story 3.3). */
    effort: text("effort"),
    note: text("note"),
    /** The Oslo calendar date of the first logged set; a log left open counts as finished after it. */
    startedOn: date("started_on", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("session_log_status_valid", sql`${table.status} IN ('in_progress', 'finished')`),
    check(
      "session_log_effort_valid",
      sql`${table.effort} IS NULL OR ${table.effort} IN ('easy', 'ok', 'hard')`,
    ),
    index("session_log_user_idx").on(table.userId),
  ],
).enableRLS();

/** One logged set: load (null for bodyweight) and reps, numbered from 1 per exercise. */
export const setLog = pgTable(
  "set_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    sessionLogId: uuid("session_log_id")
      .notNull()
      .references(() => sessionLog.id, { onDelete: "cascade" }),
    exerciseId: text("exercise_id").notNull(),
    setNumber: smallint("set_number").notNull(),
    loadKg: doublePrecision("load_kg"),
    reps: smallint("reps").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // One set log per (session log, exercise, set number): repeating a request stores one row.
    unique("set_log_one_per_set").on(table.sessionLogId, table.exerciseId, table.setNumber),
    check("set_log_reps_valid", sql`${table.reps} >= 0`),
    check("set_log_load_valid", sql`${table.loadKg} IS NULL OR ${table.loadKg} >= 0`),
    index("set_log_user_exercise_idx").on(table.userId, table.exerciseId),
  ],
).enableRLS();

/** The logged run of a session (Story 3.2): distance in km with one decimal and time in seconds. */
export const runLog = pgTable(
  "run_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    sessionLogId: uuid("session_log_id")
      .notNull()
      .unique("run_log_one_per_session")
      .references(() => sessionLog.id, { onDelete: "cascade" }),
    distanceKm: doublePrecision("distance_km").notNull(),
    durationSeconds: integer("duration_seconds").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("run_log_distance_valid", sql`${table.distanceKm} > 0`),
    check("run_log_duration_valid", sql`${table.durationSeconds} > 0`),
    index("run_log_user_idx").on(table.userId),
  ],
).enableRLS();
