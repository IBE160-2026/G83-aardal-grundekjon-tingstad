import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Story 2.6: «Rediger profil» with the onboarding controls, the confirmation dialog with the plan's
// before → after lines, «Avbryt» that changes nothing and «Bekreft» that saves (FR3, UX-DR13,
// UX-DR26). Demo profile A: strength, full body, beginner, 2 sessions, at the gym.

async function startDemoA(page: Page) {
  await page.goto("/logg-inn");
  await page.getByRole("link", { name: "Prøv demo" }).click();
  await page.getByRole("button", { name: /^Profil A\b/ }).click();
  await expect(page).toHaveURL(/\/uke$/);
}

async function openEdit(page: Page) {
  await page
    .getByRole("navigation", { name: "Hovedmeny" })
    .getByRole("link", { name: "Profil" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Profil" })).toBeVisible();
  await page.getByRole("link", { name: "Rediger profil" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Rediger profil" })).toBeVisible();
}

const summaryValue = (page: Page, label: string) =>
  page.locator("dl > div").filter({ hasText: label }).locator("dd");

test("Profil shows the answers, and «Rediger profil» opens with them filled in", async ({
  page,
}) => {
  await startDemoA(page);
  await page
    .getByRole("navigation", { name: "Hovedmeny" })
    .getByRole("link", { name: "Profil" })
    .click();
  await expect(summaryValue(page, "Hvor trener du?")).toHaveText("På treningssenter");
  await expect(summaryValue(page, "Økter i uka")).toHaveText("2");

  await page.getByRole("link", { name: "Rediger profil" }).click();
  await expect(page.getByRole("radio", { name: "Styrke" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Hele kroppen" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "2", exact: true })).toBeChecked();
  await expect(page.getByRole("radio", { name: "På treningssenter" })).toBeChecked();
});

test("«Avbryt» changes nothing, and «Bekreft» saves the change and goes to Uke", async ({
  page,
}) => {
  await startDemoA(page);
  await openEdit(page);

  await page.getByRole("radio", { name: "Hjemme" }).check();
  await page.getByRole("button", { name: "Lagre endringer" }).click();
  const dialog = page.getByRole("dialog", { name: "Endre profilen?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    "Planen for resten av uka lages på nytt. Loggede økter beholdes.",
  );
  await expect(
    dialog.getByRole("list", { name: "Endringer i planen" }).getByRole("listitem").first(),
  ).toBeVisible();

  await dialog.getByRole("button", { name: "Avbryt" }).click();
  await expect(dialog).toBeHidden();
  await page.goto("/profil");
  await expect(summaryValue(page, "Hvor trener du?")).toHaveText("På treningssenter");

  await page.getByRole("link", { name: "Rediger profil" }).click();
  await page.getByRole("radio", { name: "Hjemme" }).check();
  await page.getByRole("button", { name: "Lagre endringer" }).click();
  await page
    .getByRole("dialog", { name: "Endre profilen?" })
    .getByRole("button", { name: "Bekreft" })
    .click();
  await expect(page).toHaveURL(/\/uke$/);

  await page.goto("/profil");
  await expect(summaryValue(page, "Hvor trener du?")).toHaveText("Hjemme");
});

test("saving the same answers says nothing was changed", async ({ page }) => {
  await startDemoA(page);
  await openEdit(page);
  await page.getByRole("button", { name: "Lagre endringer" }).click();
  // Next.js has its own route announcer with role alert, so look for the message itself.
  await expect(
    page.getByRole("alert").filter({ hasText: "Du har ikke endret noe." }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("«Rediger profil» works at 320 px without sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await startDemoA(page);
  await openEdit(page);
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(sideways).toBe(false);
});

test.describe("axe finds no WCAG 2.2 AA violations on Profil, Rediger profil and the dialog", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`in ${theme}`, async ({ page, baseURL }) => {
      await page.context().addCookies([{ name: "theme", value: theme, url: baseURL }]);
      const scan = () =>
        new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();

      await startDemoA(page);
      await page.goto("/profil");
      expect((await scan()).violations, `/profil ${theme}`).toEqual([]);
      await openEdit(page);
      expect((await scan()).violations, `/profil/rediger ${theme}`).toEqual([]);
      await page.getByRole("radio", { name: "Hjemme" }).check();
      await page.getByRole("button", { name: "Lagre endringer" }).click();
      await expect(page.getByRole("dialog", { name: "Endre profilen?" })).toBeVisible();
      expect((await scan()).violations, `dialog ${theme}`).toEqual([]);
    });
  }
});
