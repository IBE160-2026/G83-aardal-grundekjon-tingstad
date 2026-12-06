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
    "Hva synes du om knebøy?",
    "Hei",
    "Hvordan går det?",
    "Kan ikke onsdag",
    "Jeg kan ikke onsdag",
    "Dropp mandag",
    // Words that only look like a keyword.
    "Jeg vil slappe av i dag",
    "Jeg har bare min egen vekt",
  ])("messages the other tests send get the fixed demo reply: %s", (message) => {
    expect(matchRecording(message)).toBeNull();
  });

  // Story 4.5 (del 2): more phrasings reach a recording.
  it.each([
    ["Jeg er sliten i dag", "D-energy"],
    ["Er så trøtt", "D-energy"],
    ["Helt utslitt etter jobb", "D-energy"],
    ["Orker ikke i dag", "D-energy"],
    ["Jeg er i dårlig form", "D-energy"],
    ["Føler meg slapp", "D-energy"],
    ["Jeg har bare 30 minutter i dag", "C9"],
    ["Har det travelt i dag", "C9"],
    ["Rekker bare 45 min", "C9"],
    ["Kan jeg ta en kort økt?", "C9"],
    ["Jeg trener hjemme denne uka", "B-home"],
    ["Jeg kommer meg ikke på senteret", "B-home"],
    ["Jeg har ikke utstyr", "B-home"],
    ["Jeg er på reise uten treningssenter", "travel"],
    ["Jeg reiser bort i helga", "travel"],
    ["Har ikke tilgang til treningssenter", "travel"],
    ["Bor på hotell denne uka", "travel"],
    ["Jeg er borte i helga", "away"],
    ["Jeg er bortreist torsdag", "away"],
  ])("«%s» matches %s", (message, scenario) => {
    expect(matchRecording(message)?.scenario).toBe(scenario);
  });

  it.each([
    ["Jeg er borte torsdag til søndag", ["thursday", "friday", "saturday", "sunday"]],
    ["Borte fra torsdag til søndag", ["thursday", "friday", "saturday", "sunday"]],
    ["Borte tirsdag–torsdag", ["tuesday", "wednesday", "thursday"]],
    ["Borte onsdag og fredag", ["wednesday", "friday"]],
    ["Jeg er borte i helga", ["saturday", "sunday"]],
    ["Borte fredag og hele helgen", ["friday", "saturday", "sunday"]],
    ["Jeg er borte på weekend", ["saturday", "sunday"]],
    ["Borte fredag til mandag", ["monday", "friday"]],
    ["Borte søndagen", ["sunday"]],
  ])("«%s» names %j", async (message, days) => {
    expect(await demoProvider.reply(request(message))).toEqual({
      ok: true,
      reply: "Så fint at du sier fra! Her er et forslag:",
      changes: [{ type: "exclude_days", days }],
    });
  });

  it("asks for the days when «borte» names none, and proposes nothing", async () => {
    const result = await demoProvider.reply(request("Jeg skal være borte"));
    expect(result).toMatchObject({ ok: true, changes: [] });
    expect(result.ok && result.reply).toContain("Hvilke dager er du borte?");
  });

  it("every example in the fixed demo reply reaches a recording", () => {
    const examples = [...DEMO_REPLY.matchAll(/«([^»]+)»/g)].map(([, text]) => text);
    expect(examples).toHaveLength(4);
    for (const example of examples) expect(matchRecording(example), example).not.toBeNull();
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
