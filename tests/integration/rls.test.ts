import { randomUUID } from "node:crypto";

import { like, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { getDb } from "@/shared/db/client";
import { account, session, user } from "@/shared/db/schema";

// Row level security on every table (Supabase advisor: "RLS disabled in public" and "sensitive
// columns exposed"). Supabase's Data API reads `public` as the `anon` and `authenticated` roles;
// with RLS on and no policies they see nothing. The app connects as the tables' owner, which RLS
// does not apply to. Runs against the compose Postgres; skipped without DATABASE_URL, but never
// skipped in CI.
const DATABASE_URL = process.env.DATABASE_URL;
if (process.env.CI && !DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set in CI: the integration tests may not be skipped there.",
  );
}

const DOMAIN = `rls-${randomUUID().slice(0, 8)}.flexpt.test`;

/** Thrown to roll the probe transaction back, so the role and grants never outlive the test. */
class Rollback extends Error {}

describe.skipIf(!DATABASE_URL)("row level security (Supabase Data API)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("is enabled on every table in public, so a new table cannot be exposed by mistake", async () => {
    const rows = await getDb().execute<{ table_name: string; rls: boolean }>(sql`
      select c.relname as table_name, c.relrowsecurity as rls
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'p')
      order by c.relname`);

    expect(rows.length).toBeGreaterThanOrEqual(18);
    expect(rows.filter((row) => !row.rls).map((row) => row.table_name)).toEqual([]);
  });

  it("gives a role that does not own the tables no rows, even with read access, like anon", async () => {
    // A user with a session and a password account, as Better Auth stores them.
    const id = randomUUID();
    const db = getDb();
    await db.insert(user).values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
    await db.insert(session).values({
      id: randomUUID(),
      userId: id,
      token: randomUUID(),
      expiresAt: new Date(Date.now() + 60_000),
    });
    await db.insert(account).values({
      id: randomUUID(),
      userId: id,
      accountId: id,
      providerId: "credential",
      password: "hash-not-a-real-password",
    });

    const probe = `rls_probe_${randomUUID().slice(0, 8)}`;
    const seen: Record<string, number> = {};
    await db
      .transaction(async (tx) => {
        // Even the owner sees the rows.
        const [owner] = await tx.execute<{ n: number }>(
          sql`select count(*)::int as n from "account" where user_id = ${id}`,
        );
        seen.owner = owner.n;
        await tx.execute(sql.raw(`create role ${probe} nologin`));
        await tx.execute(sql.raw(`grant select on "user", "session", "account" to ${probe}`));
        await tx.execute(sql.raw(`set local role ${probe}`));
        for (const table of ["user", "session", "account"]) {
          const [row] = await tx.execute<{ n: number }>(
            sql.raw(`select count(*)::int as n from "${table}"`),
          );
          seen[table] = row.n;
        }
        throw new Rollback();
      })
      .catch((error: unknown) => {
        if (!(error instanceof Rollback)) throw error;
      });

    expect(seen).toEqual({ owner: 1, user: 0, session: 0, account: 0 });
  });
});
