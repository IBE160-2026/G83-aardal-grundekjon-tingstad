import { randomUUID } from "node:crypto";

import { eq, like } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import {
  dismissWelcomeHintAction,
  getCurrentWeek,
  isHintDismissed,
  WELCOME_HINT,
} from "@/features/plan/api";
import { previewProfileEditAction, saveProfileEditAction } from "@/features/profile/actions";
import { getProfile, saveProfile } from "@/features/profile/api";
import { UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";
import { getDb } from "@/shared/db/client";
import { planVersion, user } from "@/shared/db/schema";

// The «Rediger profil» actions (Story 2.6) and closing the welcome hint (Story 2.3) take the user
// only from the session: without one nothing is read or saved. The functions under them are
// tested with a user id in profile-edit.test.ts and plan.test.ts. Runs against the compose
// Postgres; skipped without DATABASE_URL, but never skipped in CI.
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

const DOMAIN = `signed-in-${randomUUID().slice(0, 8)}.flexpt.test`;

const STRENGTH = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 2,
  equipment: "gym",
} as const;
const AT_HOME = { ...STRENGTH, equipment: "home" };

async function strengthUser(): Promise<string> {
  const id = randomUUID();
  await getDb()
    .insert(user)
    .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
  await saveProfile(id, STRENGTH);
  await getCurrentWeek(id, new Date());
  return id;
}

const versions = async (id: string) =>
  (await getDb().select().from(planVersion).where(eq(planVersion.userId, id))).length;

const UNAUTHORIZED = { ok: false, code: "unauthorized", message: UNAUTHORIZED_MESSAGE };

describe.skipIf(!DATABASE_URL)("actions that need a signed-in user", () => {
  afterEach(() => {
    session.userId = null;
  });

  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("«Lagre endringer» and «Bekreft» ask a signed-out user to log in and change nothing", async () => {
    const id = await strengthUser();

    expect(await previewProfileEditAction(AT_HOME)).toEqual(UNAUTHORIZED);
    expect(await saveProfileEditAction(AT_HOME, "base")).toEqual(UNAUTHORIZED);

    expect(await getProfile(id)).toEqual(STRENGTH);
    expect(await versions(id)).toBe(1);
  });

  it("«Bekreft» saves the signed-in user's change and goes to Uke", async () => {
    session.userId = await strengthUser();

    const preview = await previewProfileEditAction(AT_HOME);
    expect(preview.ok).toBe(true);
    const base = preview.ok ? preview.data.base : "";
    const error = await saveProfileEditAction(AT_HOME, base).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(RedirectError);
    expect((error as RedirectError).url).toBe("/uke");
    expect(await getProfile(session.userId)).toMatchObject({ equipment: "home" });
  });

  it("closing the welcome hint does nothing without a session, and is remembered with one", async () => {
    const id = await strengthUser();

    await dismissWelcomeHintAction();
    expect(await isHintDismissed(id, WELCOME_HINT)).toBe(false);

    session.userId = id;
    await dismissWelcomeHintAction();
    expect(await isHintDismissed(id, WELCOME_HINT)).toBe(true);
  });
});
