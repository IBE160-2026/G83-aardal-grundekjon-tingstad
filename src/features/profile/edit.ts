import "server-only";

import { previewReplan, replanFromToday } from "@/features/plan/api";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import { ANSWER_MESSAGES, answersSchema, type ProfileAnswers, toProfile } from "./answers";
import { getProfile, saveProfile } from "./profile";
import { type ProfileInput, profileInputSchema } from "./schemas";

// «Rediger profil» (Story 2.6, FR3, AD-7). The answers are validated like onboarding. The preview
// shows what the change does to this week. The confirmed change replans the week through plan.api,
// and then the profile is saved, so a stale change saves nothing.

export const EDIT_MESSAGES = {
  ...ANSWER_MESSAGES,
  noProfile: "Du har ingen profil ennå. Svar på spørsmålene først.",
  unchanged: "Du har ikke endret noe.",
  stale: "Planen er allerede endret. Last siden på nytt og prøv igjen.",
  unexpected: "Vi fikk ikke lagret endringen. Prøv igjen om litt.",
} as const;

export type EditPreview = { base: string; lines: string[] };

/** The current answers in the form's shape, to fill in «Rediger profil». */
export function toAnswers(profile: ProfileInput): ProfileAnswers {
  return profile.focus === "strength"
    ? profile
    : {
        focus: "running",
        goal: profile.goal,
        longestRun: String(profile.longestRunKm).replace(".", ","),
        sessionsPerWeek: profile.sessionsPerWeek,
      };
}

/** Same profile, compared field by field in the schema's order. */
function sameProfile(a: ProfileInput, b: ProfileInput): boolean {
  return (
    JSON.stringify(profileInputSchema.parse(a)) === JSON.stringify(profileInputSchema.parse(b))
  );
}

type Parsed = { before: ProfileInput; after: ProfileInput };

async function parse(userId: string, answers: unknown): Promise<ActionResult<Parsed>> {
  const before = await getProfile(userId);
  if (!before) return fail("no_profile", EDIT_MESSAGES.noProfile);
  const parsed = answersSchema.safeParse(answers);
  if (!parsed.success) return fail("invalid_input", EDIT_MESSAGES.checkAnswers);
  const profile = toProfile(parsed.data);
  if (!profile) {
    return fail("invalid_input", EDIT_MESSAGES.longestRun, {
      longestRun: EDIT_MESSAGES.longestRun,
    });
  }
  // Running has no experience question; a running profile keeps the one it has.
  const after =
    profile.focus === "running" && before.focus === "running"
      ? { ...profile, experience: before.experience }
      : profile;
  return ok({ before, after: profileInputSchema.parse(after) });
}

/** What the change does to this week, for the confirmation dialog. Nothing is saved. */
export async function previewProfileEdit(
  userId: string,
  answers: unknown,
  now: Date,
): Promise<ActionResult<EditPreview>> {
  const parsed = await parse(userId, answers);
  if (!parsed.ok) return parsed;
  const { before, after } = parsed.data;
  if (sameProfile(before, after)) return fail("unchanged", EDIT_MESSAGES.unchanged);
  const preview = await previewReplan(userId, before, after, now);
  if (!preview) return fail("no_profile", EDIT_MESSAGES.noProfile);
  return ok(preview);
}

/**
 * Applies a confirmed change: plan.api replans from today (or starts a new program), then the
 * profile is saved. Sending it again after it went through finds an unchanged profile and does
 * nothing more (NFR9); a change built on an older plan is rejected as stale.
 */
export async function saveProfileEdit(
  userId: string,
  answers: unknown,
  base: unknown,
  now: Date,
): Promise<ActionResult<null>> {
  const parsed = await parse(userId, answers);
  if (!parsed.ok) return parsed;
  const { before, after } = parsed.data;
  if (sameProfile(before, after)) return ok(null);
  if (typeof base !== "string" || base.length > 100) {
    return fail("stale", EDIT_MESSAGES.stale);
  }
  const result = await replanFromToday(userId, { before, after, base, now });
  if (result === "stale") return fail("stale", EDIT_MESSAGES.stale);
  await saveProfile(userId, after);
  return ok(null);
}
