import { z } from "zod";

import { DAY_NAMES, type DayName, type PlanChange, planChangesSchema } from "../engine/changes";

import away from "../../../data/coach-demo/away.json";
import bGymClosed from "../../../data/coach-demo/b-gym-closed.json";
import c9 from "../../../data/coach-demo/c9-time-limited.json";
import dOutOfEnergy from "../../../data/coach-demo/d-out-of-energy.json";
import dTwoSessions from "../../../data/coach-demo/d-two-sessions.json";
import travel from "../../../data/coach-demo/travel.json";

import type { CoachProvider, CoachReply } from "./types";

// The Demo provider (AD-9): recorded replies, no key, no network. Each recording in
// `data/coach-demo/` has keyword rules, a reply and plan changes as intents (AD-10), never slot or
// exercise ids, so the engine applies them to whatever the demo user's current week is. Story 4.5
// records every Appendix C scenario that reaches a provider, plus C9. Story 4.5 (del 2) adds more
// phrasings, days read from the message for «borte», and travel without a gym. A message that
// matches no recording gets the fixed demo reply, which suggests messages to try.

export const DEMO_REPLY =
  "I demomodus svarer coachen med innspilte svar, og denne meldingen har ikke noe innspilt svar. Planen din er uendret. Prøv for eksempel «Jeg er sliten i dag», «Jeg er borte i helga», «Jeg har bare 30 minutter i dag» eller «Jeg er på reise uten treningssenter».";

const recordingSchema = z
  .object({
    scenario: z.string().min(1),
    description: z.string(),
    /** A rule matches when the message contains every keyword in it; any rule may match. */
    keywords: z.array(z.array(z.string().min(1)).min(1)).min(1),
    reply: z.string().min(1),
    changes: planChangesSchema,
    /**
     * The proposal is `exclude_days` with the days the message names; with no days, the coach
     * answers `ask` and proposes nothing. The recorded `changes` are then empty.
     */
    daysFromMessage: z.strictObject({ ask: z.string().min(1) }).optional(),
  })
  .refine((r) => !r.daysFromMessage || r.changes.length === 0, {
    message: "A recording with daysFromMessage records no changes",
  });
export type DemoRecording = z.infer<typeof recordingSchema>;

/** The recordings, validated when the module loads, so a broken file fails at once. */
export const DEMO_RECORDINGS: readonly DemoRecording[] = [
  away,
  dTwoSessions,
  travel,
  bGymClosed,
  dOutOfEnergy,
  c9,
].map((r) => recordingSchema.parse(r));

const DAY_WORDS: Record<DayName, string> = {
  monday: "mandag",
  tuesday: "tirsdag",
  wednesday: "onsdag",
  thursday: "torsdag",
  friday: "fredag",
  saturday: "lørdag",
  sunday: "søndag",
};
const DAY_PATTERN = DAY_NAMES.map((name) => DAY_WORDS[name]).join("|");
/** Two days joined by «til» or a dash, as in «fra torsdag til søndag» or «torsdag–søndag». */
const SPAN = new RegExp(`(${DAY_PATTERN})\\S*\\s*(?:til|-|–)\\s*(${DAY_PATTERN})`, "g");
const DAY = new RegExp(DAY_PATTERN, "g");

const dayOf = (word: string): DayName => DAY_NAMES.find((name) => DAY_WORDS[name] === word)!;

/**
 * The weekdays a message names, Monday first: single days («onsdag og torsdag»), spans
 * («torsdag til søndag») and the weekend («helga», «weekend»).
 */
export function daysInMessage(message: string): DayName[] {
  const text = normalise(message);
  const found = new Set<DayName>();
  for (const [, from, to] of text.matchAll(SPAN)) {
    const start = DAY_NAMES.indexOf(dayOf(from));
    const end = DAY_NAMES.indexOf(dayOf(to));
    DAY_NAMES.slice(start, end + 1).forEach((name) => found.add(name));
  }
  for (const [word] of text.matchAll(DAY)) found.add(dayOf(word));
  if (text.includes("helg") || text.includes("weekend")) {
    found.add("saturday");
    found.add("sunday");
  }
  return DAY_NAMES.filter((name) => found.has(name));
}

/** Lower case with single spaces, so «Må bli FERDIG på  40 min» matches «40 min». */
export function normalise(message: string): string {
  return message.toLocaleLowerCase("nb").replace(/\s+/g, " ").trim();
}

/** The first recording whose keyword rule the message matches, or null. */
export function matchRecording(
  message: string,
  recordings: readonly DemoRecording[] = DEMO_RECORDINGS,
): DemoRecording | null {
  const text = normalise(message);
  return (
    recordings.find((recording) =>
      recording.keywords.some((rule) => rule.every((word) => text.includes(normalise(word)))),
    ) ?? null
  );
}

/** The reply for a matched recording, with the days from the message where it takes them. */
function recordedReply(recording: DemoRecording, message: string): CoachReply {
  if (!recording.daysFromMessage) {
    return { ok: true, reply: recording.reply, changes: recording.changes };
  }
  const days = daysInMessage(message);
  if (days.length === 0) return { ok: true, reply: recording.daysFromMessage.ask, changes: [] };
  const changes: PlanChange[] = [{ type: "exclude_days", days }];
  return { ok: true, reply: recording.reply, changes };
}

export const demoProvider: CoachProvider = {
  kind: "demo",
  async reply({ message }): Promise<CoachReply> {
    const recording = matchRecording(message);
    return recording
      ? recordedReply(recording, message)
      : { ok: true, reply: DEMO_REPLY, changes: [] };
  },
};
