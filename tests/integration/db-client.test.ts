import { describe, expect, it } from "vitest";

import { connectionOptions } from "@/shared/db/client";

// Production uses Supabase's transaction pooler on port 6543, which does not support prepared
// statements (AD-5, Story 1.6). CI only uses port 5432, so this is the only check of that switch.
describe("connectionOptions", () => {
  it("turns prepared statements off for Supabase's pooler on port 6543", () => {
    expect(
      connectionOptions("postgresql://app:pw@aws-0-eu-north-1.pooler.supabase.com:6543/postgres"),
    ).toEqual({ prepare: false });
  });

  it("keeps prepared statements on for a direct connection on port 5432", () => {
    expect(connectionOptions("postgres://flexpt:flexpt@localhost:5432/flexpt")).toEqual({
      prepare: true,
    });
  });

  it("keeps prepared statements on when the URL has no port", () => {
    expect(connectionOptions("postgres://flexpt:flexpt@localhost/flexpt")).toEqual({
      prepare: true,
    });
  });

  it("explains a DATABASE_URL that is not a URL", () => {
    expect(() => connectionOptions("not a url")).toThrow("DATABASE_URL is not a valid URL");
  });
});
