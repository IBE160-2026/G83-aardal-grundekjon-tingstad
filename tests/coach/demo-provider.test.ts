import { describe, expect, it } from "vitest";

import {
  DEMO_RECORDINGS,
  DEMO_REPLY,
  demoProvider,
  matchRecording,
  normalise,
} from "@/shared/coach-provider/demo";
import type { CoachRequest } from "@/shared/coach-provider/types";

// Story 4.2: the Demo provider answers recorded scenarios with plan changes as intents (AD-9,
// AD-10), with no key and no network. Recordings never hold slot or exercise ids.

const request = (message: string): CoachRequest => ({
  message,
  plan: { weekStart: "2026-11-23", today: "2026-11-23", sessions: [] },
  profile: {
    focus: "strength",
    goal: "full_body",
    sessionsPerWeek: 2,
    equipment: "gym",
    experience: "beginner",
  },
});

describe("the Demo provider", () => {
  it.each([
    "Må bli ferdig på 40 min i dag",
    "MÅ BLI FERDIG PÅ  40 MIN",
    "Jeg har dårlig tid i dag",
  ])("answers the time-limited session scenario (C9): %s", async (message) => {
    expect(await demoProvider.reply(request(message))).toEqual({
      ok: true,
      reply: "Greit! Her er et forslag:",
      changes: [{ type: "reduce_session", reason: "time" }],
    });
  });

  it("gives the fixed demo reply and no changes when nothing matches", async () => {
    expect(await demoProvider.reply(request("Hvordan går det?"))).toEqual({
      ok: true,
      reply: DEMO_REPLY,
      changes: [],
    });
  });

  it("matches only when every keyword of a rule is in the message", () => {
    const recordings = [
      {
        scenario: "X",
        description: "",
        keywords: [["borte", "torsdag"]],
        reply: "Ok",
        changes: [],
      },
    ];
    expect(matchRecording("Jeg er borte torsdag", recordings)?.scenario).toBe("X");
    expect(matchRecording("Jeg er borte", recordings)).toBeNull();
  });

  it.each([
    "Jeg er sliten i dag",
    "Hei",
    "Hvordan går det?",
    "Kan ikke onsdag",
    "Jeg kan ikke onsdag",
    "Dropp mandag",
  ])("messages the other tests send get the fixed demo reply: %s", (message) => {
    expect(matchRecording(message)).toBeNull();
  });

  it("normalises case and spaces", () => {
    expect(normalise("  Må   bli FERDIG ")).toBe("må bli ferdig");
  });

  it("every recording is valid and holds no ids or numbers in its changes", () => {
    expect(DEMO_RECORDINGS.length).toBeGreaterThan(0);
    for (const recording of DEMO_RECORDINGS) {
      expect(JSON.stringify(recording.changes)).not.toMatch(/\d|Id"/);
    }
  });
});
