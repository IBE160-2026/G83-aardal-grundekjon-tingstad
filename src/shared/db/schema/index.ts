// The whole Drizzle schema is defined here (AD-5), including the Better Auth tables.
// Every change is a migration made with `npm run db:generate` and committed.
//
// Every table enables row level security (`.enableRLS()`) with no policies. The app connects as the
// tables' owner and is not affected, but Supabase's Data API (the `anon` and `authenticated` roles)
// can read nothing, so password hashes and session tokens are never exposed through it. A new table
// must do the same; tests/integration/rls.test.ts fails otherwise.

export * from "./auth";
export * from "./profile";
export * from "./plan";
export * from "./logging";
export * from "./coach";
