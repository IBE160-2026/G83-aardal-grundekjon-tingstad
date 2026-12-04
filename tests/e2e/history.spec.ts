import { randomUUID } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { completeOnboarding } from "./onboarding-helper";

// Story 3.7: Historikk lists the user's finished sessions newest first, and Øktdetalj shows one
// read-only (FR8, UX-DR25). A demo user comes with a logged previous week (Story 3.5 del 2).

async function startDemo(page: Page, key: "A" | "C") {
  await page.goto("/logg-inn");
  await page.getByRole("link", { name: "Prøv demo" }).click();
  await page.getByRole("button", { name: new RegExp(`^Profil ${key}\\b`) }).click();
  await expect(page).toHaveURL(/\/uke$/);
}

async function openHistory(page: Page) {
  await page
    .getByRole("navigation", { name: "Hovedmeny" })
    .getByRole("link", { name: "Historikk" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Historikk" })).toBeVisible();
  // The loading skeleton has the same heading: wait until it is gone, so checks see the real page.
  await expect(page.getByRole("status", { name: "Laster historikken" })).toHaveCount(0);
}

const rows = (page: Page) => page.getByRole("list", { name: "Fullførte økter" }).getByRole("link");

test("a demo user sees the logged sessions and opens one", async ({ page }) => {
  await startDemo(page, "A");
  await openHistory(page);
  // Profile A trains twice a week: at least last week's two sessions are listed. Wait for the
  // second row before counting, so the loading state is not counted as an empty list.
  await expect(rows(page).nth(1)).toBeVisible();
  expect(await rows(page).count()).toBeGreaterThanOrEqual(2);
  await expect(rows(page).first()).toContainText(/Fullført|Delvis fullført|Ikke fullført/);
  await expect(rows(page).first()).toContainText(/Lett|Passe|Tung|Fullført ved midnatt/);

  await rows(page).last().click();
  await expect(page).toHaveURL(/\/historikk\/[0-9a-f-]+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Fullkropp" })).toBeVisible();
  await expect(page.getByText(/^Sett 1: \d+(,\d)? kg × \d+ reps$/).first()).toBeVisible();
  // Read-only: no inputs on the detail.
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("link", { name: "Tilbake til historikken" }).click();
  await expect(page).toHaveURL(/\/historikk$/);
});

test("a run in the history shows distance, time and pace", async ({ page }) => {
  await startDemo(page, "C");
  await openHistory(page);
  await rows(page).last().click();
  await expect(page.getByText("Distanse")).toBeVisible();
  await expect(page.getByText(/^\d+(,\d)? km$/)).toBeVisible();
  await expect(page.getByText("Tid", { exact: true })).toBeVisible();
  await expect(page.getByText(/^\d+:\d{2}$/)).toBeVisible();
  await expect(page.getByText(/^\d+:\d{2} min\/km$/)).toBeVisible();
});

test("a new user sees the empty history and a way to Uke", async ({ page }) => {
  await page.goto("/registrer");
  await page.getByLabel("E-post").fill(`e2e-${randomUUID().slice(0, 12)}@flexpt.test`);
  await page.getByLabel("Passord").fill("hemmelig1");
  await page.getByRole("button", { name: "Registrer" }).click();
  await completeOnboarding(page);
  await openHistory(page);
  await expect(
    page.getByText("Ingen økter ennå. Når du har logget din første økt, dukker den opp her."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Gå til Uke" }).click();
  await expect(page).toHaveURL(/\/uke$/);
});

test("Historikk works at 320 px and 200 % text without sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await startDemo(page, "A");
  await openHistory(page);
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(sideways).toBe(false);
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no WCAG 2.2 AA violations on Historikk and Øktdetalj in ${theme}`, async ({
    page,
    baseURL,
  }) => {
    await page.context().addCookies([{ name: "theme", value: theme, url: baseURL }]);
    const scan = () =>
      new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    await startDemo(page, "A");
    await openHistory(page);
    expect((await scan()).violations, `list ${theme}`).toEqual([]);
    await rows(page).first().click();
    await expect(page.getByRole("link", { name: "Tilbake til historikken" })).toBeVisible();
    expect((await scan()).violations, `detail ${theme}`).toEqual([]);
  });
}
