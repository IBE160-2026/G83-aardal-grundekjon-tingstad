import { randomUUID } from "node:crypto";

import { asc, eq, like } from "drizzle-orm";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chooseProgramAction, getCurrentWeek } from "@/features/plan/api";
import { RENEWAL_MESSAGES } from "@/features/plan/renewal";
import { saveProfile } from "@/features/profile/api";
import { UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";
import { getDb } from "@/shared/db/client";
import { program, user } from "@/shared/db/schema";

// Story 2.7: the program card's buttons post `answer` to `chooseProgramAction` (R13, NFR9). The
// action reads the clock itself, so the tests set the system time to week 9 of a program that
// starts Monday 23 November 2026. Runs against the compose Postgres; skipped without DATABASE_URL,
// but never skipped in CI.
const DATABASE_URL = process.env.DATABASE_URL;
if (process.env.CI && !DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set in CI: the integration tests may not be skipped there.",
  );
}

const session = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/shared/auth/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/auth/session")>();
  return { ...actual, getUserId: async () => session.userId };
});

class RedirectError extends Error {
  constructor(readonly url: string) {
    super(`redirect to ${url}`);
  }
}

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));

const DOMAIN = `renewal-${randomUUID().slice(0, 8)}.flexpt.test`;
const MONDAY = new Date("2026-11-23T10:00:00Z");
const WEEK_9 = new Date("2027-01-20T10:00:00Z");

/** The card's form with the pressed button's `answer`. */
function press(answer: string): FormData {
  const form = new FormData();
  form.set("answer", answer);
  return form;
}

async function redirectOf(run: Promise<unknown>): Promise<string> {
  const error = await run.then(
    () => null,
    (reason: unknown) => reason,
  );
  if (!(error instanceof RedirectError)) {
    throw new Error(`expected a redirect, got ${JSON.stringify(error)}`);
  }
  return error.url;
}

async function strengthUser(): Promise<string> {
  const id = randomUUID();
  await getDb()
    .insert(user)
    .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
  await saveProfile(id, {
    focus: "strength",
    experience: "beginner",
    mainFocus: "full_body",
    sessionsPerWeek: 2,
    equipment: "gym",
  });
  await getCurrentWeek(id, MONDAY);
  return id;
}

const programs = (userId: string) =>
  getDb().select().from(program).where(eq(program.userId, userId)).orderBy(asc(program.createdAt));

describe.skipIf(!DATABASE_URL)("the program card's action (Story 2.7)", () => {
  beforeEach(() => {
    // Only Date is faked, so the database driver's timers keep working.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(WEEK_9);
  });

  afterEach(() => {
    vi.useRealTimers();
    session.userId = null;
  });

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("«Fortsett med dette» stores continue and goes to Uke", async () => {
    session.userId = await strengthUser();

    expect(await redirectOf(chooseProgramAction(null, press("continue")))).toBe("/uke");

    expect((await programs(session.userId)).map((p) => [p.isCurrent, p.renewalAnswer])).toEqual([
      [true, "continue"],
    ]);
  });

  it("«Ja, nytt program» stores new, starts a new program and goes to Uke", async () => {
    session.userId = await strengthUser();

    expect(await redirectOf(chooseProgramAction(null, press("new")))).toBe("/uke");

    expect((await programs(session.userId)).map((p) => [p.isCurrent, p.renewalAnswer])).toEqual([
      [false, "new"],
      [true, null],
    ]);
  });

  it("returns a plain-text message for an invalid answer and stores nothing", async () => {
    session.userId = await strengthUser();

    expect(await chooseProgramAction(null, press("maybe"))).toBe(RENEWAL_MESSAGES.invalid);
    expect(await chooseProgramAction(null, new FormData())).toBe(RENEWAL_MESSAGES.invalid);

    expect((await programs(session.userId)).map((p) => p.renewalAnswer)).toEqual([null]);
  });

  it("asks a signed-out user to log in again", async () => {
    expect(await chooseProgramAction(null, press("continue"))).toBe(UNAUTHORIZED_MESSAGE);
  });
});
