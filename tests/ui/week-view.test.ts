import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { CurrentWeek } from "@/features/plan/week";
import { WeekView } from "@/features/plan/components/week-view";
import { NEW_WEEK_BANNER, NO_SESSIONS_LEFT, PROGRAM_CARD_TEXT } from "@/features/plan/view";

// Uke's banner (Story 2.5), program card (Story 2.7) and empty first week (Story 2.3). E2E cannot
// set the clock to week 9 or to a week with no sessions left, so these are drawn on the server
// from a fixed week. The actions are stubs: the card and the hint only need something to post to.
vi.mock("@/features/plan/actions", () => ({
  chooseProgramAction: async () => null,
  dismissWelcomeHintAction: async () => undefined,
}));

const STRENGTH_WEEK: CurrentWeek = {
  weekStart: "2026-11-30",
  programStart: "2026-11-23",
  today: "2026-11-30",
  focus: "strength",
  isNewWeek: false,
  programCard: false,
  paces: {},
  sessions: [
    {
      slotId: "00000000-0000-4000-8000-000000000001",
      date: "2026-12-01",
      weekday: 2,
      kind: "strength",
      nameKey: "full_body",
      distanceKm: null,
    },
    {
      slotId: "00000000-0000-4000-8000-000000000002",
      date: "2026-12-03",
      weekday: 4,
      kind: "strength",
      nameKey: "full_body",
      distanceKm: null,
    },
  ],
};

function render(week: CurrentWeek, finishedSlotIds: string[] = []): string {
  return renderToStaticMarkup(
    createElement(WeekView, { week, showWelcome: false, finishedSlotIds }),
  );
}

/** The part of the page before the counter, where the banner and the card belong. */
const beforeCounter = (html: string) => html.slice(0, html.indexOf('role="progressbar"'));

describe("Uke's banner, program card and empty week", () => {
  it("shows the new-week banner as a named note above the counter, with no close button", () => {
    const html = render({ ...STRENGTH_WEEK, isNewWeek: true });

    expect(beforeCounter(html)).toContain('role="note" aria-label="Ny uke"');
    expect(beforeCounter(html)).toContain(NEW_WEEK_BANNER);
    expect(html).toContain("0 av 2 økter");
    expect(html).not.toContain("<button");
  });

  it("hides the banner once a session of the week is finished", () => {
    const html = render({ ...STRENGTH_WEEK, isNewWeek: true }, [STRENGTH_WEEK.sessions[0].slotId]);

    expect(html).not.toContain('aria-label="Ny uke"');
    expect(html).toContain("1 av 2 økter");
  });

  it("shows the program card in week 9 above the counter, with both answers and no banner", () => {
    const html = render({ ...STRENGTH_WEEK, programCard: true });

    const top = beforeCounter(html);
    expect(top).toContain('role="note" aria-label="Nytt program"');
    expect(top).toContain(PROGRAM_CARD_TEXT);
    // Each button posts `answer` (chooseProgramAction reads that field) with its own value.
    const buttons = [...top.matchAll(/<button([^>]*)>([^<]*)<\/button>/g)].map(
      ([, attributes, text]) => ({
        text,
        name: attributes.match(/name="([^"]*)"/)?.[1],
        value: attributes.match(/value="([^"]*)"/)?.[1],
      }),
    );
    expect(buttons).toEqual([
      { text: "Ja, nytt program", name: "answer", value: "new" },
      { text: "Fortsett med dette", name: "answer", value: "continue" },
    ]);
    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html).not.toContain('aria-label="Ny uke"');
  });

  it("says the plan comes on Monday, with no counter, when the first week has no sessions left", () => {
    const html = render({
      ...STRENGTH_WEEK,
      weekStart: "2026-11-23",
      programStart: "2026-11-27",
      today: "2026-11-27",
      sessions: [],
    });

    expect(html).toContain(NO_SESSIONS_LEFT);
    expect(html).not.toContain('role="progressbar"');
    expect(html).not.toMatch(/\d+ av \d+ økter/);
    expect(html).not.toContain("Neste økt");
  });
});

describe("Uke's previous pace (Story 3.5)", () => {
  const EASY = "00000000-0000-4000-8000-000000000011";
  const LONG = "00000000-0000-4000-8000-000000000012";
  const RUNNING_WEEK: CurrentWeek = {
    ...STRENGTH_WEEK,
    focus: "running",
    paces: { [EASY]: "6:00" },
    sessions: [
      {
        slotId: EASY,
        date: "2026-11-30",
        weekday: 1,
        kind: "run",
        nameKey: "easy_short",
        distanceKm: 2,
      },
      { slotId: LONG, date: "2026-12-05", weekday: 6, kind: "run", nameKey: "long", distanceKm: 4 },
    ],
  };

  it("shows «Sist: m:ss min/km» on a run with a previous pace, and nothing on one without", () => {
    const html = render(RUNNING_WEEK);

    expect(html.match(/Sist: /g)).toHaveLength(1);
    expect(html).toContain("Sist: 6:00 min/km");
    // The line belongs to the easy short run's row (Monday), not the long run's (Saturday).
    const sist = html.indexOf("Sist: 6:00");
    expect(sist).toBeGreaterThan(html.indexOf("Mandag"));
    expect(sist).toBeLessThan(html.indexOf("Lørdag"));
  });
});
