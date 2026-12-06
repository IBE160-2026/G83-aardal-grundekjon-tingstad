import { describe, expect, it } from "vitest";

import { historyDate } from "@/features/logging/components/history-view";

// The date on Historikk and Øktdetalj (Story 3.7): weekday, day and month in Norwegian.
describe("historyDate (code review Epic 3)", () => {
  it.each([
    ["2026-11-24", "Tirsdag 24. november"],
    // Sunday is the last weekday, not the first.
    ["2026-11-29", "Søndag 29. november"],
    ["2027-01-04", "Mandag 4. januar"],
  ])("gives %s as «%s»", (date, text) => {
    expect(historyDate(date)).toBe(text);
  });
});
