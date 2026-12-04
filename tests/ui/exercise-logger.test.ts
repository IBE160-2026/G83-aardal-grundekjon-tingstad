import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ExerciseLogger } from "@/features/logging/components/exercise-logger";

// Story 2.7b: the exercise card's guidance from the old program (R13). Drawn on the server from
// fixed props, like Uke in week-view.test.ts. The actions and the router are stubs: the card only
// needs something to call.
vi.mock("@/features/logging/actions", () => ({
  logSetAction: async () => ({ ok: true, data: { setNumber: 1 } }),
  removeSetAction: async () => ({ ok: true, data: undefined }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
}));

const BASE: ComponentProps<typeof ExerciseLogger> = {
  slotId: "00000000-0000-4000-8000-000000000001",
  exercise: {
    exerciseId: "Leg_Press",
    name: "Beinpress",
    sets: 3,
    reps: 10,
    bodyweight: false,
    logged: [],
    status: "not_started",
    nextSetNumber: 1,
  },
  active: true,
  firstTime: true,
  initialLoad: "",
  initialReps: "10",
  announced: null,
  lastTime: null,
  recommended: null,
  guide: { name: "Knebøy med stang", loadKg: 60 },
};

const render = (props: Partial<ComponentProps<typeof ExerciseLogger>> = {}) =>
  renderToStaticMarkup(createElement(ExerciseLogger, { ...BASE, ...props }));

const GUIDE = "I forrige program: Knebøy med stang, 60 kg";

describe("the exercise card's guidance from the old program (Story 2.7b)", () => {
  it("shows the old exercise and its load above the first-time hint, with an empty load field", () => {
    const html = render();

    expect(html).toContain(GUIDE);
    expect(html.indexOf(GUIDE)).toBeLessThan(html.indexOf("Velg en vekt du kan løfte"));
    expect(html).toMatch(/<input[^>]*name="load"[^>]*value=""/);
    expect(html).not.toContain("Forrige:");
  });

  it("shows «Forrige / Anbefalt» and no guidance once the exercise is logged", () => {
    const html = render({
      firstTime: false,
      lastTime: { loadKg: 50, reps: 10 },
      recommended: 52.5,
    });

    expect(html).not.toContain("I forrige program");
    expect(html).toContain("Forrige: 50 kg");
    expect(html).toContain("Anbefalt: 52,5 kg");
  });

  it("shows no guidance for a bodyweight exercise or without a guide", () => {
    const bodyweight = render({ exercise: { ...BASE.exercise, bodyweight: true } });
    expect(bodyweight).not.toContain("I forrige program");

    expect(render({ guide: null })).not.toContain("I forrige program");
  });
});
