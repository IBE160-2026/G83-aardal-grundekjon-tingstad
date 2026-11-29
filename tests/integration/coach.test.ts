import { randomUUID } from "node:crypto";

import { and, eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import { countCoachMessage } from "@/features/account/api";
import { CHAT_MESSAGES, limitReply, listMessages, sendMessage } from "@/features/coach/api";
import { getCurrentWeek } from "@/features/plan/api";
import { saveProfile } from "@/features/profile/api";
import type { CoachProvider, CoachReply, CoachRequest } from "@/shared/coach-provider";
import { DEMO_REPLY, demoProvider } from "@/shared/coach-provider/demo";
import { getDb } from "@/shared/db/client";
import { coachMessage, coachUsage, user } from "@/shared/db/schema";

// Story 4.1: the coach chat (FR9, AD-9, AD-12, NFR7, NFR9). Runs against the compose Postgres;
// skipped without DATABASE_URL, but never skipped in CI.
const DATABASE_URL = process.env.DATABASE_URL;
if (process.env.CI && !DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set in CI: the integration tests may not be skipped there.",
  );
}

const DOMAIN = `coach-${randomUUID().slice(0, 8)}.flexpt.test`;
// Profile A trains Tuesday and Thursday; Wednesday 25 November 2026, Oslo.
const NOW = new Date("2026-11-25T10:00:00Z");
const GYM = {
  focus: "strength",
  experience: "beginner",
  mainFocus: "full_body",
  sessionsPerWeek: 2,
  equipment: "gym",
} as const;

async function newUser() {
  const id = randomUUID();
  await getDb()
    .insert(user)
    .values({ id, name: "Mari Testesen", email: `${id.slice(0, 8)}@${DOMAIN}` });
  await saveProfile(id, GYM);
  await getCurrentWeek(id, NOW);
  return id;
}

/** A provider that records what it was asked and answers with the given replies in turn. */
function fakeProvider(...replies: CoachReply[]) {
  const requests: CoachRequest[] = [];
  const provider: CoachProvider = {
    kind: "live",
    reply: vi.fn(async (request: CoachRequest): Promise<CoachReply> => {
      requests.push(request);
      return replies.shift() ?? { ok: true, reply: "Greit!" };
    }),
  };
  return { provider, requests };
}

const send = (userId: string, text: string, provider: CoachProvider, requestId = randomUUID()) =>
  sendMessage(userId, { requestId, text }, { provider, isDemo: false, now: NOW, limit: 20 });

describe.skipIf(!DATABASE_URL)("the coach chat (Story 4.1)", () => {
  afterAll(async () => {
    await getDb()
      .delete(user)
      .where(like(user.email, `%@${DOMAIN}`));
  });

  it("stores the user's message and the coach's reply, and lists them oldest first", async () => {
    const id = await newUser();
    const { provider } = fakeProvider({ ok: true, reply: "Ta det rolig i dag." });

    const result = await send(id, "  Jeg er sliten i dag  ", provider);

    expect(result).toMatchObject({ ok: true, data: { content: "Ta det rolig i dag." } });
    const messages = await listMessages(id);
    expect(messages.map(({ role, content, status }) => ({ role, content, status }))).toEqual([
      { role: "user", content: "Jeg er sliten i dag", status: "answered" },
      { role: "coach", content: "Ta det rolig i dag.", status: null },
    ]);
  });

  it("sends the provider only the message, this week's plan and the training fields", async () => {
    const id = await newUser();
    const { provider, requests } = fakeProvider();

    await send(id, "Jeg har lite tid", provider);

    const [request] = requests;
    expect(Object.keys(request).sort()).toEqual(["message", "plan", "profile"]);
    expect(request.message).toBe("Jeg har lite tid");
    expect(request.profile).toEqual({
      focus: "strength",
      goal: "full_body",
      sessionsPerWeek: 2,
      equipment: "gym",
      experience: "beginner",
    });
    expect(request.plan.weekStart).toBe("2026-11-23");
    // The program starts on Wednesday 25 November, so the first week holds only Thursday.
    expect(request.plan.sessions).toEqual([
      expect.objectContaining({ date: "2026-11-26", kind: "strength", distanceKm: null }),
    ]);
    expect(request.plan.sessions[0].exercises.length).toBeGreaterThan(0);
    // No name, email or ids leave the app.
    const sent = JSON.stringify(request);
    expect(sent).not.toContain("Mari");
    expect(sent).not.toContain(DOMAIN);
    expect(sent).not.toContain(id);
  });

  it("the same request twice stores one pair and calls the provider once (NFR9)", async () => {
    const id = await newUser();
    const { provider } = fakeProvider({ ok: true, reply: "Første svar" });
    const requestId = randomUUID();

    const first = await send(id, "Hei", provider, requestId);
    const second = await send(id, "Hei", provider, requestId);

    expect(second).toEqual(first);
    expect(provider.reply).toHaveBeenCalledTimes(1);
    expect(await listMessages(id)).toHaveLength(2);
  });

  it("a failure stores no reply, and «Prøv igjen» with the same request id answers it", async () => {
    const id = await newUser();
    const { provider } = fakeProvider(
      { ok: false, reason: "timeout" },
      { ok: true, reply: "Nå gikk det." },
    );
    const requestId = randomUUID();

    expect(await send(id, "Hei", provider, requestId)).toEqual({
      ok: false,
      code: "coach_failed",
      message: CHAT_MESSAGES.failed,
    });
    expect((await listMessages(id)).map((m) => [m.role, m.status])).toEqual([["user", "failed"]]);

    expect(await send(id, "Hei", provider, requestId)).toMatchObject({
      ok: true,
      data: { content: "Nå gikk det." },
    });
    expect((await listMessages(id)).map((m) => [m.role, m.status])).toEqual([
      ["user", "answered"],
      ["coach", null],
    ]);
  });

  it("over the daily limit gives the fixed reply and calls no provider", async () => {
    const id = await newUser();
    const { provider } = fakeProvider();
    const limited = (text: string) =>
      sendMessage(
        id,
        { requestId: randomUUID(), text },
        { provider, isDemo: false, now: NOW, limit: 2 },
      );

    await limited("En");
    await limited("To");
    const third = await limited("Tre");

    expect(third).toMatchObject({ ok: true, data: { content: limitReply(2) } });
    expect(provider.reply).toHaveBeenCalledTimes(2);
    const [usage] = await getDb().select().from(coachUsage).where(eq(coachUsage.userId, id));
    expect(usage).toMatchObject({ day: "2026-11-25", count: 2 });
  });

  it("the limit counts per Oslo day", async () => {
    const id = await newUser();
    expect(await countCoachMessage(id, "2026-11-25", 1)).toBe(true);
    expect(await countCoachMessage(id, "2026-11-25", 1)).toBe(false);
    expect(await countCoachMessage(id, "2026-11-26", 1)).toBe(true);
  });

  it("two messages at the same time never both take the last place", async () => {
    const id = await newUser();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => countCoachMessage(id, "2026-11-25", 3)),
    );
    expect(results.filter(Boolean)).toHaveLength(3);
  });

  it("demo users get the demo reply and are not counted", async () => {
    const id = await newUser();
    const result = await sendMessage(
      id,
      { requestId: randomUUID(), text: "Kan ikke onsdag" },
      { provider: demoProvider, isDemo: true, now: NOW, limit: 1 },
    );
    expect(result).toMatchObject({ ok: true, data: { content: DEMO_REPLY } });
    expect(await getDb().select().from(coachUsage).where(eq(coachUsage.userId, id))).toEqual([]);
  });

  it.each([
    ["empty", "   ", CHAT_MESSAGES.empty],
    ["too long", "a".repeat(1001), CHAT_MESSAGES.tooLong],
  ])(
    "an %s message is rejected with a field error and nothing is stored",
    async (_n, text, error) => {
      const id = await newUser();
      const { provider } = fakeProvider();
      expect(await send(id, text, provider)).toEqual({
        ok: false,
        code: "invalid",
        message: error,
        fieldErrors: { text: error },
      });
      expect(provider.reply).not.toHaveBeenCalled();
      expect(await listMessages(id)).toEqual([]);
    },
  );

  it("never shows or answers another user's messages", async () => {
    const other = await newUser();
    const id = await newUser();
    const { provider } = fakeProvider();
    const requestId = randomUUID();
    await send(other, "Mitt", provider, requestId);

    // The same request id from another user is a new message for that user.
    await send(id, "Ditt", provider, requestId);

    expect((await listMessages(id)).map((m) => m.content)).toEqual(["Ditt", "Greit!"]);
    const otherRows = await getDb()
      .select()
      .from(coachMessage)
      .where(and(eq(coachMessage.userId, other), eq(coachMessage.role, "user")));
    expect(otherRows.map((m) => m.content)).toEqual(["Mitt"]);
  });
});
