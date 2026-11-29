import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

import type { CoachProvider, CoachReply, CoachRequest } from "./types";

// The Live provider (AD-9): Claude through the official SDK, with a structured result. It checks
// `stop_reason` before reading content and validates the result with Zod. Every failure becomes a
// reason, never an exception, so the caller can show the error bubble with the plan unchanged.
// Nothing here writes message contents to a log (AD-12).

export const DEFAULT_COACH_MODEL = "claude-haiku-5-5";
/** How long one reply may take before it counts as a timeout. */
export const COACH_TIMEOUT_MS = 20_000;
const MAX_TOKENS = 2_000;

const SYSTEM_PROMPT = [
  "Du er coachen i treningsappen Flex PT. Du svarer på norsk bokmål, i du-form, kort og oppmuntrende.",
  "Brukeren forteller om uka si. Du får meldingen, ukeplanen og treningsprofilen som JSON.",
  "Du endrer aldri planen selv, og du lover ikke endringer: planendringer krever brukerens godkjenning i appen.",
  "Du gir aldri medisinske råd. Ved smerte, skade eller symptomer ber du brukeren kontakte lege.",
  'Svar bare med JSON på formen {"reply": "..."}.',
].join(" ");

/** The structured result: a reply of at most 2000 characters. */
const resultSchema = z.object({ reply: z.string().trim().min(1).max(2000) }).strict();

const RESULT_JSON_SCHEMA = {
  type: "object",
  properties: { reply: { type: "string" } },
  required: ["reply"],
  additionalProperties: false,
} as const;

/** The request body sent to the API: only the message, the plan week and the training fields. */
export function buildLiveRequest(request: CoachRequest, model: string) {
  const { message, plan, profile } = request;
  return {
    model,
    max_tokens: MAX_TOKENS,
    system: SYSTEM_PROMPT,
    output_config: {
      effort: "low" as const,
      format: { type: "json_schema" as const, schema: RESULT_JSON_SCHEMA },
    },
    messages: [
      {
        role: "user" as const,
        content: JSON.stringify({ message, plan, profile }),
      },
    ],
  };
}

/** Reads the structured reply, or says why it cannot be used. */
export function readReply(response: Anthropic.Message): CoachReply {
  if (response.stop_reason === "refusal") return { ok: false, reason: "refusal" };
  if (response.stop_reason !== "end_turn") return { ok: false, reason: "invalid" };
  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  const parsed = resultSchema.safeParse(json);
  return parsed.success ? { ok: true, reply: parsed.data.reply } : { ok: false, reason: "invalid" };
}

type MessagesClient = Pick<Anthropic, "messages">;

export function createLiveProvider(options: {
  client?: MessagesClient;
  model?: string;
  timeoutMs?: number;
}): CoachProvider {
  const model = options.model || DEFAULT_COACH_MODEL;
  const timeout = options.timeoutMs ?? COACH_TIMEOUT_MS;
  return {
    kind: "live",
    async reply(request) {
      try {
        // One retry at most, so a slow API cannot hold the chat for many timeouts in a row.
        const client = options.client ?? new Anthropic({ maxRetries: 1 });
        const response = await client.messages.create(buildLiveRequest(request, model), {
          timeout,
        });
        return readReply(response);
      } catch (error) {
        if (error instanceof Anthropic.APIConnectionTimeoutError) {
          return { ok: false, reason: "timeout" };
        }
        // Log only the kind of error and its status, never the request or the message.
        const status = error instanceof Anthropic.APIError ? error.status : undefined;
        console.error("Coach provider failed", { name: (error as Error)?.name, status });
        return { ok: false, reason: "api_error" };
      }
    },
  };
}
