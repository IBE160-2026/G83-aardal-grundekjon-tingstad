import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { DAY_PATTERNS } from "../../src/shared/engine/plan-constants";
import { isoWeekday, toOsloDate } from "../../src/shared/lib/dates";

// Story 3.1: logging a strength session set by set as a demo user (FR7, UX-DR8, UX-DR17,
// UX-DR18, NFR8). Only a demo profile with a session today can log it:
// profile A trains Tue and Thu, profile B Mon, Tue, Thu, Fri and Sat. On Wednesday and Sunday no
// strength demo has a session, and the tests are skipped; the integration tests cover logging
// with injected dates on every day.

const weekday = isoWeekday(toOsloDate(new Date()));
const profile = DAY_PATTERNS[2].includes(weekday as 2)
  ? "A"
  : DAY_PATTERNS[5].includes(weekday as 1)
    ? "B"
    : null;

/** Opens today's session from Uke, and returns how many sessions Uke counted as finished first. */
async function openTodaysSession(page: Page): Promise<number> {
  await page.goto("/logg-inn");
  await page.getByRole("link", { name: "Prøv demo" }).click();
  await page.getByRole("button", { name: new RegExp(`^Profil ${profile}\\b`) }).click();
  await expect(page).toHaveURL(/\/uke$/);
  const finished = await finishedOnUke(page);
  await page.locator('a[href^="/okt/"]').first().click();
  await expect(page).toHaveURL(/\/okt\/[0-9a-f-]+$/);
  return finished;
}

/** The number of finished sessions on Uke's counter, «N av M økter». */
async function finishedOnUke(page: Page): Promise<number> {
  const text = await page.getByText(/^\d+ av \d+ økter$/).textContent();
  return Number(text?.split(" ")[0]);
}

/** Opens the first exercise and waits for its card, so the fields exist before they are read. */
async function openFirstExercise(page: Page) {
  await page.locator('main ul a[href^="/okt/"]').first().click();
  await expect(page.getByRole("button", { name: "Logg sett" })).toBeVisible();
}

const loadField = (page: Page) => page.getByRole("textbox", { name: "Vekt (kg)" });
const repsField = (page: Page) => page.getByRole("textbox", { name: "Reps" });

test.describe("logging a strength session (Story 3.1)", () => {
  test.skip(profile === null, "No strength demo profile has a session today (Wed or Sun).");

  test("logs a full session: overview, every set, auto-advance, and every exercise done", async ({
    page,
  }) => {
    const finishedBefore = await openTodaysSession(page);
    // The tab bar is hidden while a session is logged.
    await expect(page.getByRole("navigation", { name: "Hovedmeny" })).toHaveCount(0);
    const rows = page.locator('main ul a[href^="/okt/"]');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    await expect(rows.first()).toContainText("Ikke startet");

    await rows.first().click();
    await expect(
      page.getByText(
        "Velg en vekt du kan løfte kontrollert. Neste gang foreslår vi en vekt til deg.",
      ),
    ).toHaveCount(0);
    // The demo logged this exercise last week (Story 3.5 del 2): no first-time hint above, and
    // the «Forrige» line shows what was lifted last time.
    await expect(page.getByText(/^Forrige:/)).toBeVisible();

    // Log until the app goes back to the overview after the last exercise.
    const onOverview = () => /^\/okt\/[0-9a-f-]+$/.test(new URL(page.url()).pathname);
    const label = page.getByText(/^(Sett \d+ av \d+|Alle sett er logget)/).first();
    const where = async () =>
      `${page.url()} ${await label.textContent({ timeout: 1000 }).catch(() => "")}`;
    for (let guard = 0; guard < 60 && !onOverview(); guard++) {
      if ((await loadField(page).count()) > 0 && (await loadField(page).inputValue()) === "") {
        await loadField(page).fill("20");
      }
      const before = await where();
      await page.getByRole("button", { name: "Logg sett" }).click();
      // Either the next set of this exercise, the next exercise, or the overview.
      await expect.poll(where).not.toBe(before);
    }

    await expect(page).toHaveURL(/\/okt\/[0-9a-f-]+$/);
    await expect(
      page.locator('main ul a[href^="/okt/"]').filter({ hasText: "Ferdig" }),
    ).toHaveCount(count);

    // Story 3.3: finish with an effort; «Fullfør» is unavailable until one is chosen.
    await page.getByRole("link", { name: "Fullfør økt" }).click();
    await expect(page.getByRole("heading", { name: "Hvor anstrengende var økta?" })).toBeVisible();
    await expect(page.getByText("Jeg hadde 2–3 reps igjen")).toBeVisible();
    const finish = page.getByRole("button", { name: "Fullfør" });
    await expect(finish).toHaveAttribute("aria-disabled", "true");
    await page.getByRole("radio", { name: /^Passe/ }).check();
    await page.getByRole("textbox", { name: /Noe du vil huske/ }).fill("Bra økt");
    await finish.click();

    // Story 3.6: the finished-session popup with the summary, a message, an English quote and the
    // next session; «Ferdig» goes to Uke.
    const popup = page.getByRole("dialog", { name: /^Bra jobba/ });
    await expect(popup).toBeVisible();
    await expect(popup).toContainText(/\d+ øvelser · \d+ sett · (Fullført|Delvis fullført)/);
    await expect(popup.locator('[lang="en"]')).toHaveCount(1);
    // Story 3.8: decorative confetti behind the content, hidden from screen readers.
    await expect(popup.getByTestId("confetti")).toBeVisible();
    await expect(popup.getByTestId("confetti")).toHaveAttribute("aria-hidden", "true");
    await expect(popup.getByTestId("confetti-static")).toBeHidden();
    await expect(popup).toContainText(/Neste økt: |Neste ukes plan kommer mandag\./);
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(scan.violations, "popup").toEqual([]);
    await popup.getByRole("button", { name: "Ferdig" }).click();

    // Uke counts the finished session and marks it; the session is locked.
    await expect(page).toHaveURL(/\/uke$/);
    // The demo seed finished the earlier sessions this week, so check today's row (the only one
    // that opens /okt/) and that the counter went up by one.
    await expect(page.locator('a[href^="/okt/"]').first()).toContainText("Fullført");
    expect(await finishedOnUke(page)).toBe(finishedBefore + 1);
    await page.locator('a[href^="/okt/"]').first().click();
    await expect(page.getByText("Økta er fullført.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Fullfør økt" })).toHaveCount(0);
  });

  test("rejects a negative value with a message linked to the field, and removes a set", async ({
    page,
  }) => {
    await openTodaysSession(page);
    await openFirstExercise(page);

    await repsField(page).fill("-1");
    await page.getByRole("button", { name: "Logg sett" }).click();
    await expect(repsField(page)).toHaveAccessibleDescription("Reps kan ikke være negativt.");

    await repsField(page).fill("8");
    if ((await loadField(page).count()) > 0) await loadField(page).fill("22,5");
    await page.getByRole("button", { name: "Logg sett" }).click();
    await expect(page.getByRole("status")).toHaveText("Sett 1 logget. Neste!");
    await expect(page.getByRole("button", { name: /^Endre sett 1/ })).toBeVisible();

    await page.getByRole("button", { name: "Fjern sett 1" }).click();
    await expect(page.getByRole("button", { name: /^Endre sett 1/ })).toHaveCount(0);
  });

  test("restores the next set after a reload", async ({ page }) => {
    await openTodaysSession(page);
    await openFirstExercise(page);
    if ((await loadField(page).count()) > 0) await loadField(page).fill("20");
    await page.getByRole("button", { name: "Logg sett" }).click();
    await expect(page.getByText(/^Sett 2 av/)).toBeVisible();

    await page.reload();
    await expect(page.getByText(/^Sett 2 av/)).toBeVisible();
    await page.goto("/uke");
    await expect(page.getByText("Fortsett økta")).toBeVisible();
  });

  test("shows no confetti with reduced motion, only a calm static marker (Story 3.8)", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTodaysSession(page);
    // Finishing with nothing logged is allowed (not completed); it opens the same popup.
    await page.getByRole("link", { name: "Fullfør økt" }).click();
    await page.getByRole("radio", { name: /^Lett/ }).check();
    await page.getByRole("button", { name: "Fullfør" }).click();
    const popup = page.getByRole("dialog", { name: /^Bra jobba/ });
    await expect(popup).toBeVisible();
    await expect(popup.getByTestId("confetti")).toBeHidden();
    await expect(popup.getByTestId("confetti-static")).toBeVisible();
    await expect(popup.getByRole("button", { name: "Ferdig" })).toBeVisible();
  });

  test("keeps − value + on one line at 320 px and 200 % text, with labelled buttons", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openTodaysSession(page);
    await openFirstExercise(page);
    await page.addStyleTag({ content: "html { font-size: 200%; }" });

    const minus = page.getByRole("button", { name: "Reduser reps med 1" });
    const plus = page.getByRole("button", { name: "Øk reps med 1" });
    const [a, b, field] = await Promise.all([
      minus.boundingBox(),
      plus.boundingBox(),
      repsField(page).boundingBox(),
    ]);
    expect(Math.abs((a?.y ?? 0) - (b?.y ?? 1))).toBeLessThan(2);
    expect(Math.abs((a?.y ?? 0) - (field?.y ?? 1))).toBeLessThan(2);
    expect(a?.width).toBeGreaterThanOrEqual(55);
    const sideways = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(sideways).toBe(false);

    // Keyboard: the plus button changes the value.
    const before = await repsField(page).inputValue();
    await plus.focus();
    await page.keyboard.press("Enter");
    await expect(repsField(page)).toHaveValue(String(Number(before) + 1));
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe finds no WCAG 2.2 AA violations on the overview and the card in ${theme}`, async ({
      page,
      baseURL,
    }) => {
      await page.context().addCookies([{ name: "theme", value: theme, url: baseURL }]);
      const scan = () =>
        new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      await openTodaysSession(page);
      expect((await scan()).violations, `overview ${theme}`).toEqual([]);
      await openFirstExercise(page);
      await expect(page.getByRole("button", { name: "Logg sett" })).toBeVisible();
      expect((await scan()).violations, `card ${theme}`).toEqual([]);
    });
  }
});
