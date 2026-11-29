import { describe, expect, it } from "vitest";

import {
  classifyMedical,
  offeredExercise,
  R11_REPLY,
  type UpcomingExercise,
} from "@/features/coach/medical";

// Story 4.4: medical statements are caught in code before any provider (AD-11, FR13, R11).

const SQUAT: UpcomingExercise = { name: "Knebøy med stang", primaryMuscles: ["quadriceps"] };
const BENCH: UpcomingExercise = { name: "Benkpress", primaryMuscles: ["chest"] };

describe("classifyMedical", () => {
  it("«Det gjør vondt i kneet»: pain in the knee, and a swap is offered for a squat", () => {
    const result = classifyMedical("Det gjør vondt i kneet");
    expect(result).toEqual({ kind: "pain", bodyPart: "knee" });
    expect(offeredExercise(result, [BENCH, SQUAT])).toBe("Knebøy med stang");
  });

  it("«Jeg har brystsmerter»: an acute symptom, never a swap", () => {
    const result = classifyMedical("Jeg har brystsmerter");
    expect(result).toEqual({ kind: "acute" });
    expect(offeredExercise(result, [BENCH, SQUAT])).toBeNull();
  });

  it("«Jeg har vondt i ryggen» without a matching exercise: no swap", () => {
    const result = classifyMedical("Jeg har vondt i ryggen");
    expect(result).toEqual({ kind: "pain", bodyPart: "back" });
    expect(offeredExercise(result, [BENCH, SQUAT])).toBeNull();
  });

  it.each([
    "Jeg er sliten i dag",
    "Må bli ferdig på 40 min i dag",
    "Jeg er borte torsdag til søndag",
    "Treningssenteret er stengt",
  ])("a message with no medical words is not caught: %s", (message) => {
    expect(classifyMedical(message)).toEqual({ kind: "none" });
  });

  it("an acute symptom wins over pain in a body part", () => {
    expect(classifyMedical("Vondt i kneet og jeg ble svimmel")).toEqual({ kind: "acute" });
  });

  it.each([
    ["Jeg besvimte på trening", "acute"],
    ["Jeg har tung pust", "acute"],
    ["Armen er nummen", "acute"],
    ["Jeg har forstuet ankelen", "pain"],
    ["Skulderen verker", "pain"],
    ["Jeg har en strekk i låret", "pain"],
  ])("matches stems and endings: %s", (message, kind) => {
    expect(classifyMedical(message).kind).toBe(kind);
  });

  it("pain without a body part it knows gives no swap", () => {
    const result = classifyMedical("Jeg har vondt");
    expect(result).toEqual({ kind: "pain", bodyPart: null });
    expect(offeredExercise(result, [SQUAT])).toBeNull();
  });

  it("is case-insensitive", () => {
    expect(classifyMedical("DET GJØR VONDT I KNEET")).toEqual({ kind: "pain", bodyPart: "knee" });
  });

  it("the R11 reply is the fixed text, with no exclamation mark", () => {
    expect(R11_REPLY).toBe(
      "Vi kan beklageligvis ikke bistå med medisinsk rådgivning. Anbefaler deg å ta kontakt med legen eller annen hjelp for videre oppfølging.",
    );
    expect(R11_REPLY).not.toContain("!");
  });
});
