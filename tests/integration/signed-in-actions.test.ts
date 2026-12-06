import { randomUUID } from "node:crypto";

import { eq, like } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import {
  finishSessionAction,
  logSetAction,
  removeSetAction,
  saveRunAction,
} from "@/features/logging/actions";
import { saveRun } from "@/features/logging/api";
import {
  dismissWelcomeHintAction,
  getCurrentWeek,
  isHintDismissed,
  WELCOME_HINT,
} from "@/features/plan/api";
import { previewProfileEditAction, saveProfileEditAction } from "@/features/profile/actions";
import { getProfile, saveProfile } from "@/features/profile/api";
import { UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";
import * as dbClient from "@/shared/db/client";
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

  it("the logging actions ask a signed-out user to log in, and turn a database error into the save message", async () => {
    const slotId = randomUUID();
    const set = { slotId, exerciseId: "Barbell_Squat", setNumber: 1, load: 20, reps: 10 };
    const run = { slotId, distance: "5,0", duration: "30:00" };
    const finish = { slotId, effort: "ok" };

    // Signed out: nothing is read or saved.
    expect(await logSetAction(set)).toEqual(UNAUTHORIZED);
    expect(await removeSetAction({ slotId, exerciseId: "Barbell_Squat", setNumber: 1 })).toEqual(
      UNAUTHORIZED,
    );
    expect(await saveRunAction(run)).toEqual(UNAUTHORIZED);
    expect(await finishSessionAction(finish)).toEqual(UNAUTHORIZED);

    // Signed in, but the database is down: the save message, and the client keeps its values.
    session.userId = randomUUID();
    const down = vi.spyOn(dbClient, "getDb").mockImplementation(() => {
      throw new Error("database down");
    });
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const saveFailed = (message: string) => ({ ok: false, code: "unexpected", message });
      expect(await logSetAction(set)).toEqual(saveFailed("Kunne ikke lagre settet. Prøv igjen."));
      expect(await removeSetAction({ slotId, exerciseId: "Barbell_Squat", setNumber: 1 })).toEqual(
        saveFailed("Kunne ikke lagre settet. Prøv igjen."),
      );
      expect(await saveRunAction(run)).toEqual(saveFailed("Kunne ikke lagre økta. Prøv igjen."));
      expect(await finishSessionAction(finish)).toEqual(
        saveFailed("Kunne ikke lagre økta. Prøv igjen."),
      );
      expect(logged).toHaveBeenCalledTimes(4);
    } finally {
      down.mockRestore();
      logged.mockRestore();
    }
  });

  it("«Fullfør» opens the popup with ?mal=1 only on the run that reaches the running goal (Story 3.6)", async () => {
    // The action reads the clock itself (AD-13), so only Date is faked; timers stay real for pg.
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date("2026-11-23T10:00:00Z"));
      const id = randomUUID();
      await getDb()
        .insert(user)
        .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
      await saveProfile(id, {
        focus: "running",
        experience: "beginner",
        goal: "5k",
        longestRunKm: 3,
        sessionsPerWeek: 3,
      });
      session.userId = id;
      const [monday, wednesday] = (await getCurrentWeek(id, new Date()))!.sessions;
      const finish = (slotId: string) =>
        finishSessionAction({ slotId, effort: "ok" }).catch((reason: unknown) => reason);

      // Below the 5 km goal: the popup without the goal.
      await saveRun(id, { slotId: monday.slotId, distance: "4,0", duration: "25:00" }, new Date());
      expect(((await finish(monday.slotId)) as RedirectError).url).toBe(
        `/okt/${monday.slotId}/ferdig`,
      );

      // The run that reaches it: ?mal=1, so the popup celebrates the goal.
      vi.setSystemTime(new Date(`${wednesday.date}T10:00:00Z`));
      await saveRun(
        id,
        { slotId: wednesday.slotId, distance: "5,0", duration: "30:00" },
        new Date(),
      );
      expect(((await finish(wednesday.slotId)) as RedirectError).url).toBe(
        `/okt/${wednesday.slotId}/ferdig?mal=1`,
      );
      // A second press finishes nothing more: no celebration again.
      expect(((await finish(wednesday.slotId)) as RedirectError).url).toBe(
        `/okt/${wednesday.slotId}/ferdig`,
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
