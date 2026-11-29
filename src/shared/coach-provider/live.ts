import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

import { planChangesSchema } from "../engine/changes";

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
  "Når brukeren trenger en endring i planen, foreslår du den i changes, og du skriver en kort tekst i reply, for eksempel «Greit! Her er et forslag:».",
  "Mulige endringer: exclude_days (dager brukeren ikke kan trene), move_session (flytt en økt fra en dag til en annen), drop_session (dropp økta på en dag), reduce_session (lite energi eller dårlig tid i dag: reason energy eller time), swap_exercise (bytt en øvelse, med navnet slik det står i planen) og swap_to_bodyweight (trening hjemme uten utstyr).",
  "Du oppgir aldri tall, datoer eller id-er: appen regner ut sett, distanser og dager og sjekker reglene.",
  "Trengs ingen endring, er changes en tom liste. Du lover ikke endringer: brukeren må godkjenne forslaget i appen.",
  "Du gir aldri medisinske råd. Nevner brukeren smerte, skade, sykdom eller symptomer, setter du medicalCondition til true og foreslår ingen endringer; ellers er den false.",
].join(" ");

/** The structured result: a reply of at most 2000 characters and the proposed plan changes. */
const resultSchema = z.strictObject({
  reply: z.string().trim().min(1).max(2000),
  changes: planChangesSchema,
  /** True when the message mentions a medical condition: the whole result is dropped (AD-11). */
  medicalCondition: z.boolean(),
});

/** Keywords the structured-output schema does not take; Zod still checks these bounds. */
const UNSUPPORTED_KEYWORDS = new Set(["$schema", "maxItems", "minLength", "maxLength"]);

/**
 * The JSON schema for the API, derived from the engine's change types (AD-9, AD-10). `oneOf`
 * becomes `anyOf`, and keywords the API does not take are left out.
 */
export function toModelSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toModelSchema);
  if (!schema || typeof schema !== "object") return schema;
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (UNSUPPORTED_KEYWORDS.has(key)) continue;
    if (key === "minItems" && typeof value === "number" && value > 1) continue;
    result[key === "oneOf" ? "anyOf" : key] = toModelSchema(value);
  }
  return result;
}

const RESULT_JSON_SCHEMA = toModelSchema(z.toJSONSchema(resultSchema)) as Record<string, unknown>;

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
  return parsed.success
    ? {
        ok: true,
        reply: parsed.data.reply,
        changes: parsed.data.changes,
        medicalCondition: parsed.data.medicalCondition,
      }
    : { ok: false, reason: "invalid" };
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
