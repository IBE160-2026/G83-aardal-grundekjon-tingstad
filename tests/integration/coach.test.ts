import { randomUUID } from "node:crypto";

import { and, eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import { countCoachMessage } from "@/features/account/api";
import {
  answerSwapOffer,
  approveProposal,
  CHAT_MESSAGES,
  R11_REPLY,
  rejectProposal,
  SWAP_REPLY,
  limitReply,
  listMessages,
  ruleBreakReply,
  sendMessage,
} from "@/features/coach/api";
import { logSet } from "@/features/logging/api";
import { getCurrentWeek, getSession } from "@/features/plan/api";
import { saveProfile } from "@/features/profile/api";
import type { CoachProvider, CoachReply, CoachRequest } from "@/shared/coach-provider";
import { DEMO_REPLY, demoProvider } from "@/shared/coach-provider/demo";
import { getDb } from "@/shared/db/client";
import {
  changeProposal,
  coachMessage,
  coachUsage,
  planDayExclusion,
  planWeek,
  user,
} from "@/shared/db/schema";
import { CHANGE_REASONS, type PlanChange } from "@/shared/engine/changes";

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

const RUNNER = {
  focus: "running",
  experience: "beginner",
  goal: "5k",
  longestRunKm: 3,
  sessionsPerWeek: 3,
} as const;

async function newUser(profile: typeof GYM | typeof RUNNER = GYM) {
  const id = randomUUID();
  await getDb()
    .insert(user)
    .values({ id, name: "Mari Testesen", email: `${id.slice(0, 8)}@${DOMAIN}` });
  await saveProfile(id, profile);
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
      return replies.shift() ?? { ok: true, reply: "Greit!", changes: [] };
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
    const { provider } = fakeProvider({ ok: true, reply: "Ta det rolig i dag.", changes: [] });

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
    const { provider } = fakeProvider({ ok: true, reply: "Første svar", changes: [] });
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
      { ok: true, reply: "Nå gikk det.", changes: [] },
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

  it("«Prøv igjen» on a failed message does not use another place in the daily limit", async () => {
    const id = await newUser();
    const { provider } = fakeProvider(
      { ok: false, reason: "timeout" },
      { ok: true, reply: "Nå gikk det.", changes: [] },
    );
    const requestId = randomUUID();

    await send(id, "Hei", provider, requestId);
    await send(id, "Hei", provider, requestId);

    const [usage] = await getDb().select().from(coachUsage).where(eq(coachUsage.userId, id));
    expect(usage).toMatchObject({ day: "2026-11-25", count: 1 });
  });

  it("an error after the message is stored leaves it failed, so «Prøv igjen» works", async () => {
    const id = await newUser();
    const provider: CoachProvider = {
      kind: "live",
      reply: vi
        .fn<CoachProvider["reply"]>()
        .mockRejectedValueOnce(new Error("connection reset"))
        .mockResolvedValueOnce({ ok: true, reply: "Nå gikk det.", changes: [] }),
    };
    const requestId = randomUUID();

    await expect(send(id, "Hei", provider, requestId)).rejects.toThrow("connection reset");
    expect((await listMessages(id)).map((m) => [m.role, m.status])).toEqual([["user", "failed"]]);

    expect(await send(id, "Hei", provider, requestId)).toMatchObject({
      ok: true,
      data: { content: "Nå gikk det." },
    });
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

  /** The current version of the user's plan weeks, to show a proposal changes nothing. */
  const versions = async (userId: string) =>
    (await getDb().select().from(planWeek).where(eq(planWeek.userId, userId))).map(
      (week) => week.currentVersion,
    );

  it("a valid proposal is stored as pending with its lines and base, and the plan is unchanged", async () => {
    const id = await newUser();
    const before = await versions(id);
    const { provider } = fakeProvider({
      ok: true,
      reply: "Greit! Her er et forslag:",
      changes: [{ type: "reduce_session", reason: "time" }],
    });

    const result = await send(id, "Må bli ferdig på 40 min i dag", provider);

    // The program starts on Wednesday, so Thursday's full-body session is the next one (R8).
    expect(result.ok && result.data.content).toBe("Greit! Her er et forslag:");
    const proposal = result.ok ? result.data.proposal : null;
    expect(proposal?.status).toBe("pending");
    expect(proposal?.lines.length).toBeGreaterThan(0);
    expect(proposal?.lines.every((line) => line.startsWith("Torsdag") && line.includes("→"))).toBe(
      true,
    );

    const [row] = await getDb().select().from(changeProposal).where(eq(changeProposal.userId, id));
    expect(row).toMatchObject({
      status: "pending",
      changes: [{ type: "reduce_session", reason: "time" }],
      lines: proposal?.lines,
      baseVersion: 1,
      reason: null,
    });
    expect(row.baseWeekId).toBeTruthy();
    expect(await versions(id)).toEqual(before);

    // The stored chat shows the card again.
    const messages = await listMessages(id);
    expect(messages.at(-1)?.proposal).toEqual(proposal);
  });

  it("a rule break is stored as discarded, shows the explanation and no card", async () => {
    const id = await newUser();
    const before = await versions(id);
    const { provider } = fakeProvider({
      ok: true,
      reply: "Greit!",
      changes: [{ type: "drop_session", day: "monday" }],
    });

    const result = await send(id, "Dropp mandag", provider);

    const reason = CHANGE_REASONS.noSession("monday");
    expect(result).toMatchObject({
      ok: true,
      data: { content: ruleBreakReply(reason), proposal: null },
    });
    const [row] = await getDb().select().from(changeProposal).where(eq(changeProposal.userId, id));
    expect(row).toMatchObject({ status: "discarded", reason, lines: [] });
    expect(await versions(id)).toEqual(before);
    expect((await listMessages(id)).at(-1)?.proposal).toBeNull();
  });

  it("a repeated request returns the same proposal and stores one (NFR9)", async () => {
    const id = await newUser();
    const { provider } = fakeProvider({
      ok: true,
      reply: "Greit!",
      changes: [{ type: "reduce_session", reason: "energy" }],
    });
    const requestId = randomUUID();

    const first = await send(id, "Sliten", provider, requestId);
    const second = await send(id, "Sliten", provider, requestId);

    expect(second).toEqual(first);
    expect(
      await getDb().select().from(changeProposal).where(eq(changeProposal.userId, id)),
    ).toHaveLength(1);
  });

  it("the demo C9 recording proposes fewer sets for the demo user's week", async () => {
    const id = await newUser();
    const result = await sendMessage(
      id,
      { requestId: randomUUID(), text: "Må bli ferdig på 40 min i dag" },
      { provider: demoProvider, isDemo: true, now: NOW },
    );
    expect(result).toMatchObject({ ok: true, data: { content: "Greit! Her er et forslag:" } });
    const lines = result.ok ? (result.data.proposal?.lines ?? []) : [];
    // Profile A: 3 sets × 10 reps become 2 sets.
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((line) => / 3 × 10 → .* 2 × 10$/.test(line))).toBe(true);
  });

  /** Sends a message whose fake reply proposes the given changes, and returns the proposal id. */
  async function propose(userId: string, changes: PlanChange[]) {
    const { provider } = fakeProvider({ ok: true, reply: "Greit! Her er et forslag:", changes });
    const result = await send(userId, "Forslag", provider);
    if (!result.ok || !result.data.proposal) throw new Error("expected a pending proposal");
    return result.data.proposal.id;
  }

  const statusOf = async (proposalId: string) =>
    (await getDb().select().from(changeProposal).where(eq(changeProposal.id, proposalId)))[0]
      ?.status;

  /** Thursday's session (the only one: the program starts on Wednesday) at the current version. */
  async function thursday(userId: string) {
    const week = await getCurrentWeek(userId, NOW);
    const session = week!.sessions.find((s) => s.date === "2026-11-26")!;
    return { slotId: session.slotId, detail: await getSession(userId, session.slotId) };
  }

  it("«Godkjenn» stores the next version with the change, keeps the slot, and marks it approved", async () => {
    const id = await newUser();
    const before = await thursday(id);
    const proposalId = await propose(id, [{ type: "reduce_session", reason: "time" }]);

    expect(await approveProposal(id, proposalId, NOW)).toEqual({
      ok: true,
      data: { status: "approved", todaySlotId: null },
    });

    expect(await versions(id)).toEqual([2]);
    expect(await statusOf(proposalId)).toBe("approved");
    const after = await thursday(id);
    expect(after.slotId).toBe(before.slotId);
    expect(after.detail!.exercises.map((e) => e.sets)).toEqual(
      before.detail!.exercises.map((e) => e.sets - 1),
    );
    expect((await listMessages(id)).at(-1)?.proposal?.status).toBe("approved");
  });

  it("two approvals at the same time make one new version (NFR9)", async () => {
    const id = await newUser();
    const proposalId = await propose(id, [{ type: "reduce_session", reason: "time" }]);

    const results = await Promise.all([
      approveProposal(id, proposalId, NOW),
      approveProposal(id, proposalId, NOW),
    ]);

    expect(results.map((r) => r.ok && r.data.status)).toEqual(["approved", "approved"]);
    expect(await versions(id)).toEqual([2]);
  });

  it("approving an approved proposal again returns the result without a new version", async () => {
    const id = await newUser();
    const proposalId = await propose(id, [{ type: "reduce_session", reason: "time" }]);
    await approveProposal(id, proposalId, NOW);

    expect(await approveProposal(id, proposalId, NOW)).toMatchObject({
      ok: true,
      data: { status: "approved" },
    });
    expect(await versions(id)).toEqual([2]);
  });

  it("a proposal made on an older version becomes stale and changes nothing", async () => {
    const id = await newUser();
    const older = await propose(id, [{ type: "reduce_session", reason: "time" }]);
    const newer = await propose(id, [{ type: "move_session", from: "thursday", to: "friday" }]);
    await approveProposal(id, newer, NOW);

    expect(await approveProposal(id, older, NOW)).toEqual({
      ok: true,
      data: { status: "stale", todaySlotId: null },
    });
    expect(await statusOf(older)).toBe("stale");
    expect(await versions(id)).toEqual([2]);
  });

  it("«Avvis» rejects a pending proposal and the plan is unchanged; a decided one stays", async () => {
    const id = await newUser();
    const proposalId = await propose(id, [{ type: "reduce_session", reason: "time" }]);

    expect(await rejectProposal(id, proposalId)).toEqual({
      ok: true,
      data: { status: "rejected", todaySlotId: null },
    });
    expect(await versions(id)).toEqual([1]);
    // Approving after a rejection changes nothing.
    expect(await approveProposal(id, proposalId, NOW)).toMatchObject({
      ok: true,
      data: { status: "rejected" },
    });
    expect(await versions(id)).toEqual([1]);

    // Rejecting an approved proposal leaves it approved.
    const approved = await propose(id, [{ type: "reduce_session", reason: "time" }]);
    await approveProposal(id, approved, NOW);
    expect(await rejectProposal(id, approved)).toMatchObject({
      ok: true,
      data: { status: "approved" },
    });
  });

  it("an approved exclusion is stored, and a later move to that day is a rule break", async () => {
    const id = await newUser();
    const before = await thursday(id);
    const proposalId = await propose(id, [{ type: "exclude_days", days: ["thursday"] }]);

    // Thursday's session lands on today, so «Se dagens økt» opens it.
    expect(await approveProposal(id, proposalId, NOW)).toEqual({
      ok: true,
      data: { status: "approved", todaySlotId: before.slotId },
    });
    const exclusions = await getDb()
      .select()
      .from(planDayExclusion)
      .where(eq(planDayExclusion.userId, id));
    expect(exclusions.map((row) => row.date)).toEqual(["2026-11-26"]);
    // Thursday's session moved to Wednesday (today) and kept its slot.
    const week = await getCurrentWeek(id, NOW);
    expect(week!.sessions.map((s) => [s.date, s.slotId])).toEqual([["2026-11-25", before.slotId]]);

    const { provider } = fakeProvider({
      ok: true,
      reply: "Greit!",
      changes: [{ type: "move_session", from: "wednesday", to: "thursday" }],
    });
    expect(await send(id, "Flytt til torsdag", provider)).toMatchObject({
      ok: true,
      data: { content: ruleBreakReply(CHANGE_REASONS.excluded("thursday")), proposal: null },
    });
  });

  it("a proposal whose result is no longer what the card showed becomes stale", async () => {
    const id = await newUser();
    const proposalId = await propose(id, [{ type: "reduce_session", reason: "time" }]);
    // The engine now gives other lines than the stored ones (e.g. «today's session» moved on).
    await getDb()
      .update(changeProposal)
      .set({ lines: ["Torsdag: noe annet"] })
      .where(eq(changeProposal.id, proposalId));

    expect(await approveProposal(id, proposalId, NOW)).toEqual({
      ok: true,
      data: { status: "stale", todaySlotId: null },
    });
    expect(await versions(id)).toEqual([1]);
  });

  describe("a logged session is never changed (AD-8)", () => {
    // Thursday 26 November: the day of the only session, so it can be logged.
    const THURSDAY = new Date("2026-11-26T10:00:00Z");
    const sendAt = (userId: string, text: string, provider: CoachProvider, now: Date) =>
      sendMessage(
        userId,
        { requestId: randomUUID(), text },
        { provider, isDemo: false, now, limit: 20 },
      );

    async function logThursday(userId: string) {
      const { slotId, detail } = await thursday(userId);
      const logged = await logSet(
        userId,
        {
          slotId,
          exerciseId: detail!.exercises[0].exerciseId,
          setNumber: 1,
          load: "20",
          reps: "10",
        },
        THURSDAY,
      );
      expect(logged.ok).toBe(true);
    }

    it("a proposal that changes a logged session is discarded with the explanation", async () => {
      const id = await newUser();
      await logThursday(id);
      const { provider } = fakeProvider({
        ok: true,
        reply: "Greit!",
        changes: [{ type: "drop_session", day: "thursday" }],
      });

      expect(await sendAt(id, "Dropp dagens økt", provider, THURSDAY)).toMatchObject({
        ok: true,
        data: { content: ruleBreakReply(CHANGE_REASONS.past), proposal: null },
      });
      expect(await versions(id)).toEqual([1]);
    });

    it("an approval after the session was logged is stale and writes nothing", async () => {
      const id = await newUser();
      const proposalId = await propose(id, [{ type: "exclude_days", days: ["thursday"] }]);
      await logThursday(id);

      expect(await approveProposal(id, proposalId, THURSDAY)).toEqual({
        ok: true,
        data: { status: "stale", todaySlotId: null },
      });
      expect(await versions(id)).toEqual([1]);
    });

    it("the swap offer after pain skips a logged session", async () => {
      const id = await newUser();
      const { provider } = fakeProvider();
      const before = await sendAt(id, "Det gjør vondt i kneet", provider, THURSDAY);
      expect(before.ok && before.data.medical?.swapExercise).toBeTruthy();

      await logThursday(id);
      const after = await sendAt(id, "Det gjør fortsatt vondt i kneet", provider, THURSDAY);
      expect(after).toMatchObject({
        ok: true,
        data: { content: R11_REPLY, medical: { swapExercise: null } },
      });
    });
  });

  it("another user's proposal, or an unknown id, cannot be approved or rejected", async () => {
    const owner = await newUser();
    const other = await newUser();
    const proposalId = await propose(owner, [{ type: "reduce_session", reason: "time" }]);

    for (const result of [
      await approveProposal(other, proposalId, NOW),
      await rejectProposal(other, proposalId),
      await approveProposal(owner, "not-a-uuid", NOW),
    ]) {
      expect(result).toEqual({ ok: false, code: "not_found", message: CHAT_MESSAGES.failed });
    }
    expect(await statusOf(proposalId)).toBe("pending");
    expect(await versions(owner)).toEqual([1]);
  });

  describe("pain and injury (Story 4.4)", () => {
    const usage = async (userId: string) =>
      getDb().select().from(coachUsage).where(eq(coachUsage.userId, userId));

    it("«Det gjør vondt i kneet»: the fixed reply and a swap offer, nothing sent or counted", async () => {
      const id = await newUser();
      const { provider } = fakeProvider();

      const result = await send(id, "Det gjør vondt i kneet", provider);

      expect(result).toMatchObject({
        ok: true,
        data: { content: R11_REPLY, proposal: null, medical: { answer: null } },
      });
      const offered = result.ok ? result.data.medical?.swapExercise : null;
      expect(offered).toBeTruthy();
      expect(provider.reply).not.toHaveBeenCalled();
      expect(await usage(id)).toEqual([]);
      expect(await versions(id)).toEqual([1]);
      expect((await listMessages(id)).at(-1)?.medical).toEqual({
        swapExercise: offered,
        answer: null,
      });
    });

    it("«Jeg har brystsmerter»: only the fixed reply, no swap", async () => {
      const id = await newUser();
      const { provider } = fakeProvider();
      expect(await send(id, "Jeg har brystsmerter", provider)).toMatchObject({
        ok: true,
        data: { content: R11_REPLY, medical: { swapExercise: null, answer: null } },
      });
      expect(provider.reply).not.toHaveBeenCalled();
    });

    it("«Jeg har vondt i ryggen» with no matching exercise: only the fixed reply", async () => {
      const id = await newUser(RUNNER);
      const { provider } = fakeProvider();
      expect(await send(id, "Jeg har vondt i ryggen", provider)).toMatchObject({
        ok: true,
        data: { content: R11_REPLY, medical: { swapExercise: null } },
      });
    });

    it("a medical message is not counted against the daily limit", async () => {
      const id = await newUser();
      const { provider } = fakeProvider();
      const limited = (text: string) =>
        sendMessage(
          id,
          { requestId: randomUUID(), text },
          { provider, isDemo: false, now: NOW, limit: 1 },
        );
      await limited("Jeg har vondt i skulderen");
      expect(await limited("Hei")).toMatchObject({ ok: true, data: { content: "Greit!" } });
    });

    it("«Ja, bytt» adds a swap proposal that is approved as usual; a repeat changes nothing", async () => {
      const id = await newUser();
      const { provider } = fakeProvider();
      const sent = await send(id, "Det gjør vondt i kneet", provider);
      const medicalId = sent.ok ? sent.data.id : "";
      const offered = sent.ok ? (sent.data.medical?.swapExercise ?? "") : "";

      const first = await answerSwapOffer(id, { messageId: medicalId, answer: "yes" }, NOW);
      expect(first).toMatchObject({
        ok: true,
        data: { answer: "yes", reply: { content: SWAP_REPLY, proposal: { status: "pending" } } },
      });
      const lines = first.ok ? (first.data.reply?.proposal?.lines ?? []) : [];
      expect(lines.some((line) => line.includes(offered))).toBe(true);
      expect(await versions(id)).toEqual([1]);

      const again = await answerSwapOffer(id, { messageId: medicalId, answer: "yes" }, NOW);
      expect(again).toEqual(first);
      expect(
        await getDb().select().from(changeProposal).where(eq(changeProposal.userId, id)),
      ).toHaveLength(1);

      const proposalId = first.ok ? (first.data.reply?.proposal?.id ?? "") : "";
      expect(await approveProposal(id, proposalId, NOW)).toMatchObject({
        ok: true,
        data: { status: "approved" },
      });
      expect(await versions(id)).toEqual([2]);
    });

    it("«Nei» changes nothing, and the first answer stays", async () => {
      const id = await newUser();
      const { provider } = fakeProvider();
      const sent = await send(id, "Det gjør vondt i kneet", provider);
      const medicalId = sent.ok ? sent.data.id : "";

      expect(await answerSwapOffer(id, { messageId: medicalId, answer: "no" }, NOW)).toEqual({
        ok: true,
        data: { answer: "no", reply: null },
      });
      expect(await answerSwapOffer(id, { messageId: medicalId, answer: "yes" }, NOW)).toEqual({
        ok: true,
        data: { answer: "no", reply: null },
      });
      expect(await versions(id)).toEqual([1]);
      expect((await listMessages(id)).at(-1)?.medical?.answer).toBe("no");
    });

    it("another user's offer, or an ordinary reply, cannot be answered", async () => {
      const owner = await newUser();
      const other = await newUser();
      const { provider } = fakeProvider();
      const sent = await send(owner, "Det gjør vondt i kneet", provider);
      const plain = await send(owner, "Hei", provider);
      const failed = { ok: false, code: "not_found", message: CHAT_MESSAGES.failed };
      expect(
        await answerSwapOffer(
          other,
          { messageId: sent.ok ? sent.data.id : "", answer: "yes" },
          NOW,
        ),
      ).toEqual(failed);
      expect(
        await answerSwapOffer(
          owner,
          { messageId: plain.ok ? plain.data.id : "", answer: "yes" },
          NOW,
        ),
      ).toEqual(failed);
    });

    it("a Live result with medicalCondition is dropped and the fixed reply is shown", async () => {
      const id = await newUser();
      const { provider } = fakeProvider({
        ok: true,
        reply: "Du bør hvile kneet og ta ibux.",
        changes: [{ type: "reduce_session", reason: "energy" }],
        medicalCondition: true,
      });
      expect(await send(id, "Jeg føler meg rar", provider)).toMatchObject({
        ok: true,
        data: { content: R11_REPLY, proposal: null, medical: { swapExercise: null } },
      });
      expect(
        await getDb().select().from(changeProposal).where(eq(changeProposal.userId, id)),
      ).toEqual([]);
    });
  });
});
