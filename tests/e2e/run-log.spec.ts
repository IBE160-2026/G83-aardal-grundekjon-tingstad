import { readFileSync } from "node:fs";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { exerciseLibrarySchema } from "../../src/shared/engine/exercise";
import { generateFirstWeek, type RunningProfile } from "../../src/shared/engine/plan";
import { toOsloDate } from "../../src/shared/lib/dates";

// Story 3.2: logging a run in Løpelogg as a demo user (FR7, UX-DR19, NFR9, NFR11). Only a demo
// profile with a run today can log it: profile C runs Mon, Wed and Sat,
// profile D Mon, Wed, Fri and Sun. On Tuesday and Thursday no running demo has a run, and the
// tests are skipped; the integration tests cover saving a run with injected dates.

const { exercises } = exerciseLibrarySchema.parse(
  JSON.parse(readFileSync("data/exercises/exercises.json", "utf8")),
);
const PROFILES: Record<"C" | "D", RunningProfile> = {
  C: { focus: "running", experience: "beginner", goal: "10k", longestRunKm: 3, sessionsPerWeek: 3 },
  D: {
    focus: "running",
    experience: "experienced",
    goal: "half_marathon",
    longestRunKm: 15,
    sessionsPerWeek: 4,
  },
};

const today = toOsloDate(new Date());
function todaysRun(key: "C" | "D") {
  const week = generateFirstWeek({
    profile: PROFILES[key],
    exercises,
    programStart: today,
    today,
  });
  const run = week.sessions.find((s) => s.date === today);
  return run && run.kind === "run" ? run : null;
}
const profile = todaysRun("C") ? "C" : todaysRun("D") ? "D" : null;
const run = profile ? todaysRun(profile) : null;

/** Opens today's run from Uke, and returns how many sessions Uke counted as finished first. */
async function openTodaysRun(page: Page): Promise<number> {
  await page.goto("/logg-inn");
  await page.getByRole("link", { name: "Prøv demo" }).click();
  await page.getByRole("button", { name: new RegExp(`^Profil ${profile}\\b`) }).click();
  await expect(page).toHaveURL(/\/uke$/);
  const finished = await finishedOnUke(page);
  await page.locator('a[href^="/okt/"]').first().click();
  await expect(page.getByRole("button", { name: "Fullfør økt" })).toBeVisible();
  return finished;
}

/** The number of finished sessions on Uke's counter, «N av M økter». */
async function finishedOnUke(page: Page): Promise<number> {
  const text = await page.getByText(/^\d+ av \d+ økter$/).textContent();
  return Number(text?.split(" ")[0]);
}

const distance = (page: Page) => page.getByRole("textbox", { name: "Distanse (km)" });
const duration = (page: Page) => page.getByRole("textbox", { name: "Tid (min:sek)" });

test.describe("logging a run (Story 3.2)", () => {
  test.skip(profile === null, "No running demo profile has a run today (Tue or Thu).");

  test("Løpelogg has empty steppers, one primary button and no tab bar, and saves the run", async ({
    page,
  }) => {
    const finishedBefore = await openTodaysRun(page);
    await expect(page.getByRole("navigation", { name: "Hovedmeny" })).toHaveCount(0);
    await expect(distance(page)).toHaveValue("");
    await expect(duration(page)).toHaveValue("");
    const note = page.getByText(/Denne økta skal kjennes tung\. Distansen er fast/);
    await expect(note).toHaveCount(run?.runType === "fast_short" ? 1 : 0);
    // Story 3.5: the demo ran this run type last week, so a fast short run shows the challenge.
    await expect(page.getByText(/^Sist løp du denne på/)).toHaveCount(
      run?.runType === "fast_short" ? 1 : 0,
    );

    // The steppers: 0,1 km and 5 seconds per press.
    await page.getByRole("button", { name: "Øk distanse med 0,1 km" }).click();
    await expect(distance(page)).toHaveValue("0,1");
    // Issue #111: the new value is read out, since focus stays on the button.
    await expect(
      page.locator('[aria-live="polite"]', { hasText: "Distanse (km): 0,1" }),
    ).toHaveCount(1);
    await duration(page).fill("25:00");
    await page.getByRole("button", { name: "Øk tid med 5 sekunder" }).click();
    await expect(duration(page)).toHaveValue("25:05");
    await expect(
      page.locator('[aria-live="polite"]', { hasText: "Tid (min:sek): 25:05" }),
    ).toHaveCount(1);

    await distance(page).fill("4,2");
    await page.getByRole("button", { name: "Fullfør økt" }).click();

    // The run is saved, and the effort screen opens with the running anchor texts (Story 3.3).
    await expect(page.getByRole("heading", { name: "Hvor anstrengende var økta?" })).toBeVisible();
    await expect(page.getByText("Jeg kunne prate i korte setninger")).toBeVisible();

    // Coming back before finishing shows what is saved, and Uke offers to continue.
    await page.goBack();
    await expect(distance(page)).toHaveValue("4,2");
    await expect(duration(page)).toHaveValue("25:05");
    await page.goto("/uke");
    await expect(page.getByText("Fortsett økta")).toBeVisible();

    // Finish it: Uke marks it, and Løpelogg is locked.
    await page.locator('a[href^="/okt/"]').first().click();
    await page.getByRole("button", { name: "Fullfør økt" }).click();
    await page.getByRole("radio", { name: /^Lett/ }).check();
    await page.getByRole("button", { name: "Fullfør" }).click();
    // Story 3.6: the popup sums up the run with distance, time and pace; «Ferdig» goes to Uke.
    const popup = page.getByRole("dialog", { name: /^Bra jobba/ });
    await expect(popup).toContainText("4,2 km · 25:05 · 5:58 min/km");
    await expect(popup.locator('[lang="en"]')).toHaveCount(1);
    await popup.getByRole("button", { name: "Ferdig" }).click();
    await expect(page).toHaveURL(/\/uke$/);
    // The demo seed finished earlier runs this week: check today's row and the counter.
    await expect(page.locator('a[href^="/okt/"]').first()).toContainText("Fullført");
    expect(await finishedOnUke(page)).toBe(finishedBefore + 1);
    await page.locator('a[href^="/okt/"]').first().click();
    await expect(page.getByText(/Økta er fullført\. Du løp 4,2 km på 25:05\./)).toBeVisible();
  });

  test("shows a message linked to the field for invalid values and saves nothing", async ({
    page,
  }) => {
    await openTodaysRun(page);
    await distance(page).fill("0");
    await duration(page).fill("31");
    await page.getByRole("button", { name: "Fullfør økt" }).click();
    await expect(distance(page)).toHaveAccessibleDescription("Distansen må være mer enn 0 km.");
    await expect(duration(page)).toHaveAccessibleDescription(
      "Skriv tiden som min:sek, for eksempel 25:30.",
    );
    await page.reload();
    await expect(distance(page)).toHaveValue("");
  });

  test("keeps − value + on one line at 320 px and 200 % text", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openTodaysRun(page);
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
    const [minus, field, plus] = await Promise.all([
      page.getByRole("button", { name: "Reduser tid med 5 sekunder" }).boundingBox(),
      duration(page).boundingBox(),
      page.getByRole("button", { name: "Øk tid med 5 sekunder" }).boundingBox(),
    ]);
    expect(Math.abs((minus?.y ?? 0) - (plus?.y ?? 1))).toBeLessThan(2);
    expect(Math.abs((minus?.y ?? 0) - (field?.y ?? 1))).toBeLessThan(2);
    const sideways = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(sideways).toBe(false);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe finds no WCAG 2.2 AA violations on Løpelogg in ${theme}`, async ({
      page,
      baseURL,
    }) => {
      await page.context().addCookies([{ name: "theme", value: theme, url: baseURL }]);
      await openTodaysRun(page);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations, theme).toEqual([]);
    });
  }
});
