import { randomUUID } from "node:crypto";

import { eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import { getCurrentWeek } from "@/features/plan/api";
import { getProfile, saveProfile } from "@/features/profile/api";
import { EDIT_MESSAGES, previewProfileEdit, saveProfileEdit } from "@/features/profile/edit";
import { saveProfile as saveProfileSpy } from "@/features/profile/profile";
import { getDb } from "@/shared/db/client";
import { planVersion, program, user } from "@/shared/db/schema";

// `saveProfile` runs as usual; one test makes it fail once to show the plan change is undone too.
vi.mock("@/features/profile/profile", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/profile/profile")>();
  return { ...actual, saveProfile: vi.fn(actual.saveProfile) };
});

// Story 2.6: «Rediger profil» validates like onboarding, previews, and saves a confirmed change
// once (FR3, NFR9, AD-7). Runs against the compose Postgres; skipped without DATABASE_URL, but
// never skipped in CI.
const DATABASE_URL = process.env.DATABASE_URL;
if (process.env.CI && !DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set in CI: the integration tests may not be skipped there.",
  );
}

const DOMAIN = `profile-edit-${randomUUID().slice(0, 8)}.flexpt.test`;
const MONDAY = new Date("2026-11-23T10:00:00Z");
const WEDNESDAY = new Date("2026-11-25T10:00:00Z");
const NEXT_MONDAY = new Date("2026-11-30T10:00:00Z");

const STRENGTH = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 3,
  equipment: "gym",
} as const;
const STRENGTH_ANSWERS = {
  focus: "strength",
  mainFocus: "full_body",
  experience: "beginner",
  sessionsPerWeek: 3,
  equipment: "gym",
};

async function newUser(): Promise<string> {
  const id = randomUUID();
  await getDb()
    .insert(user)
    .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
  await saveProfile(id, STRENGTH);
  await getCurrentWeek(id, MONDAY);
  return id;
}

const versions = async (id: string) =>
  (await getDb().select().from(planVersion).where(eq(planVersion.userId, id))).length;

describe.skipIf(!DATABASE_URL)("editing the profile (Story 2.6)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("rejects invalid values on the server with a plain-text message and saves nothing", async () => {
    const id = await newUser();
    for (const answers of [
      { ...STRENGTH_ANSWERS, sessionsPerWeek: 7 },
      { focus: "running", goal: "marathon", longestRun: "5", sessionsPerWeek: 3 },
      { ...STRENGTH_ANSWERS, extra: "field" },
      "not an object",
    ]) {
      const result = await saveProfileEdit(id, answers, "base", WEDNESDAY);
      expect(result).toEqual({
        ok: false,
        code: "invalid_input",
        message: EDIT_MESSAGES.checkAnswers,
      });
    }
    // A bad longest run is refused under the field, both in the preview and when saving.
    const badKm = { focus: "running", goal: "10k", longestRun: "abc", sessionsPerWeek: 3 };
    const kmError = {
      ok: false,
      code: "invalid_input",
      message: EDIT_MESSAGES.longestRun,
      fieldErrors: { longestRun: EDIT_MESSAGES.longestRun },
    };
    expect(await previewProfileEdit(id, badKm, WEDNESDAY)).toEqual(kmError);
    expect(await saveProfileEdit(id, badKm, "base", WEDNESDAY)).toEqual(kmError);
    expect(await getProfile(id)).toEqual(STRENGTH);
    expect(await versions(id)).toBe(1);
  });

  it("says nothing changed for the same answers, and creates nothing", async () => {
    const id = await newUser();
    expect(await previewProfileEdit(id, STRENGTH_ANSWERS, WEDNESDAY)).toMatchObject({
      ok: false,
      code: "unchanged",
    });
    expect(await saveProfileEdit(id, STRENGTH_ANSWERS, "base", WEDNESDAY)).toEqual({
      ok: true,
      data: null,
    });
    expect(await versions(id)).toBe(1);
  });

  it("previews, then saves the profile and one new version; sending it again changes nothing", async () => {
    const id = await newUser();
    const atHome = { ...STRENGTH_ANSWERS, equipment: "home" };

    const preview = await previewProfileEdit(id, atHome, WEDNESDAY);
    expect(preview.ok).toBe(true);
    const base = preview.ok ? preview.data.base : "";

    expect(await saveProfileEdit(id, atHome, base, WEDNESDAY)).toEqual({ ok: true, data: null });
    expect(await saveProfileEdit(id, atHome, base, WEDNESDAY)).toEqual({ ok: true, data: null });

    expect(await getProfile(id)).toMatchObject({ equipment: "home" });
    expect(await versions(id)).toBe(2);
  });

  it("saves nothing when the change is built on an older plan", async () => {
    const id = await newUser();
    const atHome = { ...STRENGTH_ANSWERS, equipment: "home" };
    const result = await saveProfileEdit(id, atHome, "old-week:1", WEDNESDAY);
    expect(result).toMatchObject({ ok: false, code: "stale" });
    expect(await getProfile(id)).toEqual(STRENGTH);
  });

  it("saves a new session count with no new version, and next week has that many sessions", async () => {
    const id = await newUser();
    const four = { ...STRENGTH_ANSWERS, sessionsPerWeek: 4 };

    const preview = await previewProfileEdit(id, four, WEDNESDAY);
    expect(preview).toMatchObject({
      ok: true,
      data: {
        lines: ["Ingen endringer i planen denne uka.", "Nytt antall økter gjelder fra neste uke."],
      },
    });
    const base = preview.ok ? preview.data.base : "";
    expect(await saveProfileEdit(id, four, base, WEDNESDAY)).toEqual({ ok: true, data: null });

    expect(await getProfile(id)).toEqual({ ...STRENGTH, sessionsPerWeek: 4 });
    expect(await versions(id)).toBe(1);
    // The new count applies from next Monday (spec 2.6: «next week 4 sessions»).
    const nextWeek = await getCurrentWeek(id, NEXT_MONDAY);
    expect(nextWeek?.sessions).toHaveLength(4);
  });

  it("saves neither the plan nor the profile when the profile cannot be saved (one transaction)", async () => {
    const id = await newUser();
    const atHome = { ...STRENGTH_ANSWERS, equipment: "home" };
    const preview = await previewProfileEdit(id, atHome, WEDNESDAY);
    const base = preview.ok ? preview.data.base : "";

    vi.mocked(saveProfileSpy).mockRejectedValueOnce(new Error("database unavailable"));
    await expect(saveProfileEdit(id, atHome, base, WEDNESDAY)).rejects.toThrow(
      "database unavailable",
    );

    expect(await getProfile(id)).toEqual(STRENGTH);
    expect(await versions(id)).toBe(1);
    // The same form can be sent again, and then it goes through once.
    expect(await saveProfileEdit(id, atHome, base, WEDNESDAY)).toEqual({ ok: true, data: null });
    expect(await getProfile(id)).toMatchObject({ equipment: "home" });
    expect(await versions(id)).toBe(2);
  });

  it("keeps the first program when saving a new focus fails", async () => {
    const id = await newUser();
    const running = { focus: "running", goal: "5k", longestRun: "4,5", sessionsPerWeek: 2 };
    const preview = await previewProfileEdit(id, running, WEDNESDAY);
    const base = preview.ok ? preview.data.base : "";

    vi.mocked(saveProfileSpy).mockRejectedValueOnce(new Error("database unavailable"));
    await expect(saveProfileEdit(id, running, base, WEDNESDAY)).rejects.toThrow();

    expect(await getProfile(id)).toEqual(STRENGTH);
    const programs = await getDb().select().from(program).where(eq(program.userId, id));
    expect(programs.map((p) => [p.focus, p.isCurrent])).toEqual([["strength", true]]);
  });

  it("starts a new program when the focus changes to running", async () => {
    const id = await newUser();
    const running = { focus: "running", goal: "5k", longestRun: "4,5", sessionsPerWeek: 2 };

    const preview = await previewProfileEdit(id, running, WEDNESDAY);
    const base = preview.ok ? preview.data.base : "";
    expect(await saveProfileEdit(id, running, base, WEDNESDAY)).toEqual({ ok: true, data: null });

    expect(await getProfile(id)).toMatchObject({ focus: "running", longestRunKm: 4.5 });
    const programs = await getDb().select().from(program).where(eq(program.userId, id));
    expect(programs.filter((p) => p.isCurrent).map((p) => p.focus)).toEqual(["running"]);
    expect(programs).toHaveLength(2);
  });

  it.each([
    ["lowered", "3", 2],
    ["raised", "20", 10],
  ])(
    "gives a new fast short run when the longest run is %s, this week and on the program (R7)",
    async (_, longestRun, fastKm) => {
      const id = randomUUID();
      await getDb()
        .insert(user)
        .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
      // Profile D (Appendix B): the fast short run starts at 7.5 km.
      const before = { focus: "running", goal: "half_marathon", longestRunKm: 15 } as const;
      await saveProfile(id, { ...before, experience: "experienced", sessionsPerWeek: 4 });
      await getCurrentWeek(id, MONDAY);
      const fastRun = async () => {
        const [current] = await getDb().select().from(program).where(eq(program.userId, id));
        return current.fastShortRunKm;
      };
      expect(await fastRun()).toBe(7.5);

      const answers = { focus: "running", goal: "half_marathon", longestRun, sessionsPerWeek: 4 };
      const preview = await previewProfileEdit(id, answers, MONDAY);
      const base = preview.ok ? preview.data.base : "";
      expect(await saveProfileEdit(id, answers, base, MONDAY)).toEqual({ ok: true, data: null });

      // Lowered to 3 km the fast run is 2 km, not 7.5 km over the new limit; raised to 20 km it is
      // 10 km. Both on the program, for the later weeks, and on Wednesday's run this week.
      expect(await fastRun()).toBe(fastKm);
      const week = await getCurrentWeek(id, MONDAY);
      const fast = week?.sessions.filter((s) => s.nameKey === "fast_short");
      expect(fast?.map((s) => s.distanceKm)).toEqual([fastKm]);
      // Running has no experience question: the stored experience stays.
      expect(await getProfile(id)).toMatchObject({ experience: "experienced" });
    },
  );

  it("says nothing changed for an experienced runner's same answers", async () => {
    const id = randomUUID();
    await getDb()
      .insert(user)
      .values({ id, name: "", email: `${id.slice(0, 8)}@${DOMAIN}` });
    await saveProfile(id, {
      focus: "running",
      experience: "experienced",
      goal: "half_marathon",
      longestRunKm: 15,
      sessionsPerWeek: 4,
    });
    await getCurrentWeek(id, MONDAY);
    const same = { focus: "running", goal: "half_marathon", longestRun: "15", sessionsPerWeek: 4 };

    expect(await previewProfileEdit(id, same, WEDNESDAY)).toMatchObject({
      ok: false,
      code: "unchanged",
    });
    expect(await saveProfileEdit(id, same, "base", WEDNESDAY)).toEqual({ ok: true, data: null });
    expect(await getProfile(id)).toMatchObject({ experience: "experienced" });
  });
});
