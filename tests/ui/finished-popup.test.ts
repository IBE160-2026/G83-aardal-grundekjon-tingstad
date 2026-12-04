import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { FinishedPopup } from "@/features/logging/components/finished-popup";

// The finished-session popup (Story 3.6) and its confetti (Story 3.8), drawn on the server. The
// e2e tests only run on days a demo profile has a session, so this checks them on every day, and
// the reduced-motion classes that a browser test cannot switch off (code review Epic 3).
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => undefined }) }));

const BASE: ComponentProps<typeof FinishedPopup> = {
  heading: "Bra jobba, Emilie!",
  summary: "4,2 km · 25:05 · 5:58 min/km",
  message: "Du løp 0,5 km lenger enn sist. Sterk økt!",
  quote: "Strong today, stronger tomorrow.",
  goal: null,
  next: "Neste økt: Lørdag, Langtur",
};
const render = (props: Partial<ComponentProps<typeof FinishedPopup>> = {}) =>
  renderToStaticMarkup(createElement(FinishedPopup, { ...BASE, ...props }));

describe("the finished-session popup (Story 3.6, 3.8)", () => {
  it("is a named dialog with the summary, the message, the English quote, the next session and «Ferdig»", () => {
    const html = render();

    expect(html).toMatch(/<dialog[^>]*aria-labelledby="[^"]+"/);
    expect(html).toContain("Bra jobba, Emilie!");
    expect(html).toContain(BASE.summary);
    expect(html).toContain(BASE.message);
    expect(html).toContain(`<p lang="en" class="text-meta text-text-muted">${BASE.quote}</p>`);
    expect(html).toContain(BASE.next);
    expect(html).toMatch(/<button[^>]*>Ferdig<\/button>/);
    expect(html).not.toContain("Du klarte");
  });

  it("shows the goal line only when it is given", () => {
    const goal = "Du klarte 5 km! Vil du sette et nytt mål? Du finner det under Profil.";
    expect(render({ goal })).toContain(goal);
  });

  it("has decorative confetti that is hidden from screen readers and with reduced motion", () => {
    const html = render();
    const layer = html.match(/<div[^>]*data-testid="confetti"[^>]*>/)?.[0] ?? "";
    expect(layer).toContain('aria-hidden="true"');
    expect(layer).toContain("pointer-events-none");
    expect(layer).toContain("motion-reduce:hidden");
    // With reduced motion a calm, static marker shows instead.
    const marker = html.match(/<span[^>]*data-testid="confetti-static"[^>]*>/)?.[0] ?? "";
    expect(marker).toContain('aria-hidden="true"');
    expect(marker).toContain("hidden");
    expect(marker).toContain("motion-reduce:block");
  });
});
