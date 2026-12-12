import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Stepper, stepAnnouncement } from "@/shared/ui/stepper";

// Issue #111 (manual test M4): NVDA said nothing when − or + was pressed, since focus stays on the
// button. The stepper now has a hidden live region that reads the new value with its label.
const render = () =>
  renderToStaticMarkup(
    createElement(Stepper, {
      label: "Vekt (kg)",
      name: "load",
      value: "22,5",
      onChange: () => undefined,
      step: 0.5,
      noun: "vekt",
      unit: "kilo",
      decimals: true,
    }),
  );

describe("Stepper screen-reader support (issue #111)", () => {
  it("names the − and + buttons with what they change and by how much", () => {
    const html = render();
    expect(html).toContain('aria-label="Reduser vekt med 0,5 kilo"');
    expect(html).toContain('aria-label="Øk vekt med 0,5 kilo"');
  });

  it("has a hidden polite live region that is empty until a button is pressed", () => {
    const html = render();
    expect(html).toContain('<span aria-live="polite" aria-atomic="true" class="sr-only"></span>');
    // Not a second role="status": the logging screens' own status message stays unique.
    expect(html).not.toContain('role="status"');
  });

  it("announces the label and the new value", () => {
    expect(stepAnnouncement("Vekt (kg)", "23")).toBe("Vekt (kg): 23");
    expect(stepAnnouncement("Tid (min:sek)", "25:05")).toBe("Tid (min:sek): 25:05");
  });
});
