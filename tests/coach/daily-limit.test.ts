import { afterEach, describe, expect, it, vi } from "vitest";

import { coachDailyLimit, DEFAULT_COACH_DAILY_LIMIT } from "@/features/account/usage";

// The configured coach limit (AD-9), from the Epic 4 code review: the server action uses this
// default, while the integration tests pass their own limit.

describe("coachDailyLimit", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses COACH_DAILY_LIMIT when it is a positive integer", () => {
    vi.stubEnv("COACH_DAILY_LIMIT", "5");
    expect(coachDailyLimit()).toBe(5);
  });

  it.each([undefined, "", "0", "-3", "2.5", "abc"])("falls back to 20 for %s", (value) => {
    vi.stubEnv("COACH_DAILY_LIMIT", value);
    expect(coachDailyLimit()).toBe(DEFAULT_COACH_DAILY_LIMIT);
    expect(DEFAULT_COACH_DAILY_LIMIT).toBe(20);
  });
});
