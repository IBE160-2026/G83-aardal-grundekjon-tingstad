import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { RunLogger } from "@/features/logging/components/run-logger";
import { DISTANCE_STEP_KM, DURATION_STEP_SECONDS } from "@/features/logging/validation";

// Løpelogg (Story 3.2, 3.5), drawn on the server from fixed props. The e2e tests only run on days
// a demo profile has a run, so this checks the screen on every day (code review Epic 3).
vi.mock("@/features/logging/actions", () => ({ saveRunAction: async () => ({ ok: true }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined }) }));

const BASE: ComponentProps<typeof RunLogger> = {
  slotId: "00000000-0000-4000-8000-000000000001",
  runType: "easy_short",
  active: true,
  saved: null,
  previousPace: null,
};
const render = (props: Partial<ComponentProps<typeof RunLogger>> = {}) =>
  renderToStaticMarkup(createElement(RunLogger, { ...BASE, ...props }));
const FAST_NOTE = "Denne økta skal kjennes tung. Distansen er fast";

describe("Løpelogg (Story 3.2)", () => {
  it("has empty distance and time steppers with labelled buttons, and one primary button", () => {
    const html = render();

    expect(html).toContain("Distanse (km)");
    expect(html).toContain("Tid (min:sek)");
    expect(html.match(/value=""/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Øk distanse med 0,1 km"');
    expect(html).toContain('aria-label="Reduser tid med 5 sekunder"');
    expect(DISTANCE_STEP_KM).toBe(0.1);
    expect(DURATION_STEP_SECONDS).toBe(5);
    expect(html.match(/>Fullfør økt</g)).toHaveLength(1);
    expect(html).not.toContain(FAST_NOTE);
  });

  it("shows the saved values when it is opened again", () => {
    const html = render({ saved: { distanceKm: 4.2, durationSeconds: 1505 } });
    expect(html).toContain('value="4,2"');
    expect(html).toContain('value="25:05"');
  });

  it("gives a fast short run the fixed-distance note and the pace challenge (Story 3.5)", () => {
    const html = render({ runType: "fast_short", previousPace: "5:40" });
    expect(html).toContain(FAST_NOTE);
    expect(html).toContain("Sist løp du denne på 5:40 per km. Klarer du å slå det i dag?");
    // No challenge the first time.
    expect(render({ runType: "fast_short" })).not.toContain("Sist løp du denne på");
  });

  it("is locked once finished, with what was run and no steppers", () => {
    const html = render({ active: false, saved: { distanceKm: 4.2, durationSeconds: 1505 } });
    expect(html).toContain("Økta er fullført. Du løp 4,2 km på 25:05.");
    expect(html).not.toContain("<input");
    expect(html).not.toContain("Fullfør økt");
  });
});
