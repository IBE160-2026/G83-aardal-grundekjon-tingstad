import Anthropic from "@anthropic-ai/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getCoachProvider } from "@/shared/coach-provider";
import { DEMO_REPLY } from "@/shared/coach-provider/demo";
import {
  buildLiveRequest,
  COACH_TIMEOUT_MS,
  createLiveProvider,
  DEFAULT_COACH_MODEL,
  toModelSchema,
} from "@/shared/coach-provider/live";
import type { CoachRequest } from "@/shared/coach-provider/types";

// Story 4.1: the Live provider sends only what AD-12 allows, checks `stop_reason` before reading
// content, validates the result, and turns every failure into a reason (NFR7). The SDK is mocked:
// no test calls the API.

const REQUEST: CoachRequest = {
  message: "Jeg er sliten i dag",
  plan: {
    weekStart: "2026-11-23",
    today: "2026-11-25",
    sessions: [
      {
        date: "2026-11-24",
        kind: "strength",
        name: "Helkropp A",
        distanceKm: null,
        exercises: [{ name: "Knebøy", sets: 3, reps: 10 }],
      },
    ],
  },
  profile: {
    focus: "strength",
    goal: "full_body",
    sessionsPerWeek: 2,
    equipment: "gym",
    experience: "beginner",
  },
};

function message(overrides: Partial<Anthropic.Message>): Anthropic.Message {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: DEFAULT_COACH_MODEL,
    content: [
      {
        type: "text",
        text: JSON.stringify({
          reply: "Ta det rolig i dag.",
          changes: [],
          medicalCondition: false,
        }),
      },
    ],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
    ...overrides,
  } as Anthropic.Message;
}

function clientReturning(result: () => Promise<Anthropic.Message>) {
  const create = vi.fn<(body: unknown, options?: unknown) => Promise<Anthropic.Message>>(() =>
    result(),
  );
  return { client: { messages: { create } } as unknown as Pick<Anthropic, "messages">, create };
}

describe("the Live request (AD-12)", () => {
  it("holds exactly the message, the plan week and the five training fields", () => {
    const body = buildLiveRequest(REQUEST, "claude-haiku-5-5");

    expect(Object.keys(body).sort()).toEqual(
      ["max_tokens", "messages", "model", "output_config", "system"].sort(),
    );
    expect(body.model).toBe("claude-haiku-5-5");
    expect(body.messages).toHaveLength(1);
    expect(body.messages[0].role).toBe("user");

    const sent = JSON.parse(body.messages[0].content);
    expect(Object.keys(sent).sort()).toEqual(["message", "plan", "profile"]);
    expect(sent.message).toBe("Jeg er sliten i dag");
    expect(sent.plan).toEqual(REQUEST.plan);
    expect(Object.keys(sent.profile).sort()).toEqual(
      ["equipment", "experience", "focus", "goal", "sessionsPerWeek"].sort(),
    );
  });

  it("asks for a structured result with a JSON schema derived from the engine's changes", () => {
    const body = buildLiveRequest(REQUEST, DEFAULT_COACH_MODEL);
    const { format } = body.output_config;
    expect(format.type).toBe("json_schema");
    const schema = format.schema as {
      required: string[];
      properties: { changes: { items: { anyOf: { properties: { type: { const: string } } }[] } } };
    };
    expect(schema.required.sort()).toEqual(["changes", "medicalCondition", "reply"]);
    expect(schema.properties.changes.items.anyOf.map((s) => s.properties.type.const)).toEqual([
      "exclude_days",
      "move_session",
      "drop_session",
      "reduce_session",
      "swap_exercise",
      "swap_to_bodyweight",
    ]);
    // Keywords the API does not take are left out; Zod checks them instead.
    const text = JSON.stringify(schema);
    for (const keyword of ['"oneOf"', '"$schema"', '"maxItems"', '"maxLength"', '"minLength"']) {
      expect(text).not.toContain(keyword);
    }
  });

  it("toModelSchema turns oneOf into anyOf and drops unsupported keywords", () => {
    expect(
      toModelSchema({ $schema: "x", oneOf: [{ type: "array", minItems: 2, maxItems: 3 }] }),
    ).toEqual({ anyOf: [{ type: "array" }] });
  });

  it("uses the configured model, the default when none is set, and a timeout", async () => {
    const { client, create } = clientReturning(async () => message({}));
    await createLiveProvider({ client }).reply(REQUEST);
    expect((create.mock.calls[0][0] as { model: string }).model).toBe(DEFAULT_COACH_MODEL);
    expect(create.mock.calls[0][1]).toEqual({ timeout: COACH_TIMEOUT_MS });

    await createLiveProvider({ client, model: "claude-sonnet-5-5" }).reply(REQUEST);
    expect((create.mock.calls[1][0] as { model: string }).model).toBe("claude-sonnet-5-5");
  });
});

describe("the Live reply", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns the validated reply", async () => {
    const { client } = clientReturning(async () => message({}));
    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: true,
      reply: "Ta det rolig i dag.",
      changes: [],
      medicalCondition: false,
    });
  });

  it("returns the validated plan changes", async () => {
    const changes = [{ type: "reduce_session", reason: "time" }];
    const { client } = clientReturning(async () =>
      message({
        content: [
          {
            type: "text",
            text: JSON.stringify({ reply: "Greit!", changes, medicalCondition: false }),
          },
        ] as Anthropic.ContentBlock[],
      }),
    );
    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: true,
      reply: "Greit!",
      changes,
      medicalCondition: false,
    });
  });

  it("passes the medical flag on, so the caller can drop the result (AD-11)", async () => {
    const { client } = clientReturning(async () =>
      message({
        content: [
          {
            type: "text",
            text: JSON.stringify({ reply: "Hvil kneet.", changes: [], medicalCondition: true }),
          },
        ] as Anthropic.ContentBlock[],
      }),
    );
    expect(await createLiveProvider({ client }).reply(REQUEST)).toMatchObject({
      ok: true,
      medicalCondition: true,
    });
  });

  it("a change with numbers or ids is invalid content (AD-10)", async () => {
    const changes = [{ type: "reduce_session", reason: "time", sets: 2 }];
    const { client } = clientReturning(async () =>
      message({
        content: [
          {
            type: "text",
            text: JSON.stringify({ reply: "Greit!", changes, medicalCondition: false }),
          },
        ] as Anthropic.ContentBlock[],
      }),
    );
    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("a refusal is checked before the content is read", async () => {
    const { client } = clientReturning(async () => message({ stop_reason: "refusal" }));
    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: false,
      reason: "refusal",
    });
  });

  it.each([
    ["not JSON", [{ type: "text", text: "Hei!" }], "end_turn"],
    ["the wrong shape", [{ type: "text", text: JSON.stringify({ answer: "Hei" }) }], "end_turn"],
    ["an empty reply", [{ type: "text", text: JSON.stringify({ reply: "  " }) }], "end_turn"],
    ["no text block", [], "end_turn"],
    ["a cut-off reply", [{ type: "text", text: '{"reply": "Hei' }], "max_tokens"],
  ])("invalid content (%s) is a failure", async (_name, content, stopReason) => {
    const { client } = clientReturning(async () =>
      message({
        content: content as Anthropic.ContentBlock[],
        stop_reason: stopReason as Anthropic.StopReason,
      }),
    );
    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("a timeout is a failure", async () => {
    const { client } = clientReturning(async () => {
      throw new Anthropic.APIConnectionTimeoutError();
    });
    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: false,
      reason: "timeout",
    });
  });

  it("an API error is a failure, and the log holds no message contents", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { client } = clientReturning(async () => {
      throw new Anthropic.InternalServerError(500, { error: "boom" }, "boom", new Headers());
    });

    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: false,
      reason: "api_error",
    });
    expect(JSON.stringify(logged.mock.calls)).not.toContain("sliten");
  });

  it("a network error is a failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { client } = clientReturning(async () => {
      throw new Anthropic.APIConnectionError({ message: "offline" });
    });
    expect(await createLiveProvider({ client }).reply(REQUEST)).toEqual({
      ok: false,
      reason: "api_error",
    });
  });
});

describe("choosing the provider (AD-9)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("demo users always get Demo, also with COACH_MODE=live", async () => {
    vi.stubEnv("COACH_MODE", "live");
    const provider = getCoachProvider({ isDemo: true });
    expect(provider.kind).toBe("demo");
    // A message with no recording, so the answer is the fixed demo reply.
    expect(await provider.reply({ ...REQUEST, message: "Hei" })).toEqual({
      ok: true,
      reply: DEMO_REPLY,
      changes: [],
    });
  });

  it("other users get the provider set by COACH_MODE, Demo when unset", () => {
    vi.stubEnv("COACH_MODE", "live");
    expect(getCoachProvider({ isDemo: false }).kind).toBe("live");
    vi.stubEnv("COACH_MODE", "demo");
    expect(getCoachProvider({ isDemo: false }).kind).toBe("demo");
    vi.stubEnv("COACH_MODE", "");
    expect(getCoachProvider({ isDemo: false }).kind).toBe("demo");
  });
});
