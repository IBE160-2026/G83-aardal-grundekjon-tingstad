// The whole Drizzle schema is defined here (AD-5), including the Better Auth tables.
// Every change is a migration made with `npm run db:generate` and committed.

export * from "./auth";
export * from "./profile";
export * from "./plan";
export * from "./logging";
export * from "./coach";
