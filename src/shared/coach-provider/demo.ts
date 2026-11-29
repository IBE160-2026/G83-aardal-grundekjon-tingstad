import { z } from "zod";

import { planChangesSchema } from "../engine/changes";

import bGymClosed from "../../../data/coach-demo/b-gym-closed.json";
import c9 from "../../../data/coach-demo/c9-time-limited.json";
import dAway from "../../../data/coach-demo/d-away-thursday-to-sunday.json";
import dOutOfEnergy from "../../../data/coach-demo/d-out-of-energy.json";
import dTwoSessions from "../../../data/coach-demo/d-two-sessions.json";

import type { CoachProvider, CoachReply } from "./types";

// The Demo provider (AD-9): recorded replies, no key, no network. Each recording in
// `data/coach-demo/` has keyword rules, a reply and plan changes as intents (AD-10), never slot or
// exercise ids, so the engine applies them to whatever the demo user's current week is. Story 4.5
// records every Appendix C scenario that reaches a provider, plus C9. A message that matches no
// recording gets the fixed demo reply.

export const DEMO_REPLY =
  "I demomodus svarer coachen med innspilte svar, og denne meldingen har ikke noe innspilt svar. Planen din er uendret.";

const recordingSchema = z.object({
  scenario: z.string().min(1),
  description: z.string(),
  /** A rule matches when the message contains every keyword in it; any rule may match. */
  keywords: z.array(z.array(z.string().min(1)).min(1)).min(1),
  reply: z.string().min(1),
  changes: planChangesSchema,
});
export type DemoRecording = z.infer<typeof recordingSchema>;

/** The recordings, validated when the module loads, so a broken file fails at once. */
export const DEMO_RECORDINGS: readonly DemoRecording[] = [
  dAway,
  dTwoSessions,
  bGymClosed,
  dOutOfEnergy,
  c9,
].map((r) => recordingSchema.parse(r));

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

export const demoProvider: CoachProvider = {
  kind: "demo",
  async reply({ message }): Promise<CoachReply> {
    const recording = matchRecording(message);
    return recording
      ? { ok: true, reply: recording.reply, changes: recording.changes }
      : { ok: true, reply: DEMO_REPLY, changes: [] };
  },
};
