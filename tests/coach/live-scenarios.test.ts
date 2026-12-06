import { readFileSync, writeFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { sessionName } from "@/features/plan/view";
import { DEMO_RECORDINGS, demoProvider } from "@/shared/coach-provider/demo";
import { createLiveProvider, DEFAULT_COACH_MODEL } from "@/shared/coach-provider/live";
import type { CoachPlanSession, CoachRequest } from "@/shared/coach-provider/types";
import { applyChanges } from "@/shared/engine/changes";
import { exerciseLibrarySchema } from "@/shared/engine/exercise";
import { generateFirstWeek, type EngineProfile } from "@/shared/engine/plan";

// Story 4.5: the Appendix C scenarios against the LIVE model, run by a team member with their own
// key. Opt-in and never in CI: it costs money and needs ANTHROPIC_API_KEY.
//
//   COACH_LIVE_SCENARIOS=1 ANTHROPIC_API_KEY=… npx vitest run tests/coach/live-scenarios.test.ts
//
// It writes .docs/implementation-artifacts/coach-live-scenarios.md with the date, the model id
// and, per scenario, the live changes, the engine's result and whether it matches the recording.

const RUN = process.env.COACH_LIVE_SCENARIOS === "1" && !!process.env.ANTHROPIC_API_KEY;
const OUTPUT = new URL(
  "../../.docs/implementation-artifacts/coach-live-scenarios.md",
  import.meta.url,
);

const { exercises } = exerciseLibrarySchema.parse(
  JSON.parse(readFileSync(new URL("../../data/exercises/exercises.json", import.meta.url), "utf8")),
);

const MONDAY = "2026-11-23";
const B: EngineProfile = {
  focus: "strength",
  experience: "experienced",
  mainFocus: "full_body",
  sessionsPerWeek: 5,
  equipment: "gym",
};
const D: EngineProfile = {
  focus: "running",
  experience: "experienced",
  goal: "half_marathon",
  longestRunKm: 15,
  sessionsPerWeek: 4,
};
const A: EngineProfile = { ...B, experience: "beginner", sessionsPerWeek: 2 };

const SCENARIOS: { profile: EngineProfile; name: string; message: string }[] = [
  { profile: D, name: "D", message: "Jeg er borte torsdag til søndag" },
  { profile: D, name: "D", message: "Jeg har bare tid til to økter denne uka" },
  { profile: D, name: "D", message: "Jeg er helt tom for energi i dag" },
  { profile: B, name: "B", message: "Treningssenteret er stengt, jeg må trene hjemme uten utstyr" },
  { profile: A, name: "A", message: "Må bli ferdig på 40 min i dag" },
];

/** The same request shape as the app (AD-12): message, plan week and training fields. */
function requestFor(profile: EngineProfile, message: string): CoachRequest {
  const week = generateFirstWeek({ profile, exercises, programStart: MONDAY, today: MONDAY });
  const name = (id: string) => exercises.find((e) => e.id === id)?.nameNo ?? id;
  const sessions: CoachPlanSession[] = week.sessions.map((s) => ({
    date: s.date,
    kind: s.kind,
    name: sessionName(s.kind === "strength" ? s.template : s.runType),
    distanceKm: s.kind === "run" ? s.distanceKm : null,
    exercises:
      s.kind === "strength"
        ? s.exercises.map((e) => ({
            name: name(e.exerciseId),
            sets: e.sets,
            reps: e.reps,
          }))
        : [],
  }));
  return {
    message,
    plan: { weekStart: MONDAY, today: MONDAY, sessions },
    profile:
      profile.focus === "strength"
        ? {
            focus: "strength",
            goal: profile.mainFocus,
            sessionsPerWeek: profile.sessionsPerWeek,
            equipment: profile.equipment,
            experience: profile.experience,
          }
        : {
            focus: "running",
            goal: profile.goal,
            sessionsPerWeek: profile.sessionsPerWeek,
            equipment: null,
            experience: profile.experience,
          },
  };
}

describe.skipIf(!RUN)("Appendix C scenarios against the live model (Story 4.5)", () => {
  it("runs every scenario and writes the results document", { timeout: 300_000 }, async () => {
    const model = process.env.COACH_MODEL_ID || DEFAULT_COACH_MODEL;
    const provider = createLiveProvider({ model, timeoutMs: 60_000 });
    const rows: string[] = [];
    for (const { profile, name, message } of SCENARIOS) {
      const reply = await provider.reply(requestFor(profile, message));
      // The demo reply, not the recording: «borte» takes its days from the message.
      const recorded = await demoProvider.reply(requestFor(profile, message));
      if (!reply.ok) {
        rows.push(`| ${name} | ${message} | feil: ${reply.reason} | — | nei |`);
        continue;
      }
      const week = generateFirstWeek({ profile, exercises, programStart: MONDAY, today: MONDAY });
      const result = applyChanges(week, reply.changes, {
        profile,
        exercises,
        today: MONDAY,
        loggedDates: [],
        excludedDates: [],
      });
      const same =
        JSON.stringify(reply.changes) === JSON.stringify(recorded.ok ? recorded.changes : []);
      const outcome = result.ok
        ? `${result.week.sessions.length} økter, endrede dager: ${result.days.map((d) => d.date).join(", ")}`
        : `regelbrudd: ${result.reason}`;
      rows.push(
        `| ${name} | ${message} | \`${JSON.stringify(reply.changes)}\` | ${outcome} | ${same ? "ja" : "nei"} |`,
      );
    }
    writeFileSync(
      OUTPUT,
      [
        "# Coach-scenarier mot live-modellen (Story 4.5)",
        "",
        `Kjørt ${new Date().toISOString().slice(0, 10)} med modell \`${model}\`, profilenes første uke fra mandag ${MONDAY}.`,
        `Opptak i demo-modus: ${DEMO_RECORDINGS.length}. «Som opptaket» betyr samme endringsliste som i \`data/coach-demo/\`.`,
        "",
        "| Profil | Melding | Live-endringer | Resultat i motoren | Som opptaket |",
        "| --- | --- | --- | --- | --- |",
        ...rows,
        "",
      ].join("\n"),
    );
    expect(rows).toHaveLength(SCENARIOS.length);
  });
});
