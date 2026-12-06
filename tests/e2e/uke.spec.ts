import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { exerciseLibrarySchema } from "../../src/shared/engine/exercise";
import { generateFirstWeek, type EngineProfile } from "../../src/shared/engine/plan";
import { toOsloDate, weekStart } from "../../src/shared/lib/dates";

import { scrollToEnd } from "./a11y-helper";
import { completeOnboarding } from "./onboarding-helper";

// Story 2.3: Uke shows the week's plan for demo users A and C. Since Story 3.5 (del 2) a demo
// program starts last Monday with a logged week, so this week is a full week and its sessions
// before today are finished. The expected days come from the same pure engine and today's date,
// so the tests hold
// on any weekday. Needs the compose database: `docker compose up -d db && npm run db:migrate`.

const { exercises } = exerciseLibrarySchema.parse(
  JSON.parse(readFileSync("data/exercises/exercises.json", "utf8")),
);

const PROFILES: Record<"A" | "C", EngineProfile> = {
  A: {
    focus: "strength",
    experience: "beginner",
    mainFocus: "full_body",
    sessionsPerWeek: 2,
    equipment: "gym",
  },
  C: { focus: "running", experience: "beginner", goal: "10k", longestRunKm: 3, sessionsPerWeek: 3 },
};

const SESSION_NAMES: Record<string, string> = {
  full_body: "Fullkropp",
  easy_short: "Rolig kortløp",
  fast_short: "Rask kortløp",
  long: "Langtur",
};

/** What Uke should show for a demo user created just now: a full week from Monday. */
function expectedWeek(key: "A" | "C") {
  const today = toOsloDate(new Date());
  const monday = weekStart(today);
  // The days and session names of the full week; loads and distances come from progression.
  const plan = generateFirstWeek({
    profile: PROFILES[key],
    exercises,
    programStart: monday,
    today: monday,
  });
  return {
    sessions: plan.sessions,
    dayCount: 7,
    todayHasSession: plan.sessions.some((s) => s.date === today),
    finished: plan.sessions.filter((s) => s.date < today).length,
    hasLater: plan.sessions.some((s) => s.date > today),
  };
}

async function startDemo(page: Page, key: "A" | "C") {
  await page.goto("/logg-inn");
  await page.getByRole("link", { name: "Prøv demo" }).click();
  await page.getByRole("button", { name: new RegExp(`^Profil ${key}\\b`) }).click();
  await expect(page).toHaveURL(/\/uke$/);
  await expect(page.getByRole("heading", { level: 1, name: "Uke" })).toBeVisible();
}

const dayRows = (page: Page) => page.locator("main ul > li");
const scrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

for (const key of ["A", "C"] as const) {
  test(`demo profile ${key}: Uke shows the counter, the whole week and today's row`, async ({
    page,
  }) => {
    const expected = expectedWeek(key);
    await startDemo(page, key);

    // The sessions before today are finished by the demo seed and counted.
    await expect(
      page.getByText(`${expected.finished} av ${expected.sessions.length} økter`),
    ).toBeVisible();
    await expect(dayRows(page)).toHaveCount(expected.dayCount);
    // Today is marked with text, not only a border.
    const todayRow = dayRows(page).filter({ hasText: "(i dag)" });
    await expect(todayRow).toHaveCount(1);
    // A rest day says why rest matters; a day with a session names it.
    if (expected.todayHasSession) {
      await expect(todayRow).not.toContainText("Hviledag");
    } else {
      await expect(todayRow).toContainText("Hviledag");
      await expect(todayRow).toContainText(/Hvile gir|Hvile gjør/);
    }
    await expect(page.getByText("Fullført")).toHaveCount(expected.finished);
    for (const session of expected.sessions) {
      await expect(
        page
          .getByRole("link", {
            name: new RegExp(
              SESSION_NAMES[session.kind === "strength" ? session.template : session.runType],
            ),
          })
          .first(),
      ).toBeVisible();
    }
  });

  test(`demo profile ${key}: «Neste økt» is shown when today has no session`, async ({ page }) => {
    const expected = expectedWeek(key);
    await startDemo(page, key);
    const next = page.getByText(/^Neste økt: /);

    if (expected.todayHasSession || !expected.hasLater) {
      await expect(next).toHaveCount(0);
    } else {
      await expect(next).toBeVisible();
    }
  });
}

test("a session opens from Uke: a strength session lists exercises with sets and reps", async ({
  page,
}) => {
  const expected = expectedWeek("A");
  // Today's strength session opens logging (Story 3.1), so open another day's session from the
  // plan: earlier ones (finished by the demo seed) and later ones both open the plan's page.
  const later = expected.sessions.filter((s) => s.date !== toOsloDate(new Date()));
  test.skip(later.length === 0, "Profile A has no session this week other than today's");
  await startDemo(page, "A");

  await page.locator('a[href^="/uke/"]').filter({ hasText: "Fullkropp" }).first().click();

  await expect(page.getByRole("heading", { level: 1, name: "Fullkropp" })).toBeVisible();
  await expect(page.locator("main ol > li")).toHaveCount(4);
  await expect(page.locator("main ol > li").first()).toContainText("3 sett × 10 repetisjoner");
  await expect(page.getByText(/\d+ ?kg/)).toHaveCount(0);

  await page.getByRole("link", { name: "Tilbake til uka" }).click();
  await expect(page).toHaveURL(/\/uke$/);
});

test("a run shows its type and its distance in km with one decimal", async ({ page }) => {
  const expected = expectedWeek("C");
  // Today's run opens Løpelogg (Story 3.2), so open another day's run from the plan, earlier
  // (finished by the demo seed) or later.
  const later = expected.sessions.filter((s) => s.date !== toOsloDate(new Date()));
  test.skip(later.length === 0, "Profile C has no run this week other than today's");
  await startDemo(page, "C");
  const first = later[0];
  if (first.kind !== "run") throw new Error("profile C plans runs");

  await page
    .locator('a[href^="/uke/"]')
    .filter({ hasText: SESSION_NAMES[first.runType] })
    .first()
    .click();

  await expect(
    page.getByRole("heading", { level: 1, name: SESSION_NAMES[first.runType] }),
  ).toBeVisible();
  // The distance comes from progression (Story 3.4), so only its format is checked here.
  await expect(page.getByText(/^\d+,\d km$/).first()).toBeVisible();
});

// Story 2.5: the new-week banner shows only from the program's second week. A newly registered
// user is in their first week (a demo is in its second since Story 3.5 del 2), so the banner is
// absent here; the later weeks are covered by the integration tests with injected dates.
test("the new-week banner is not shown in the program's first week", async ({ page }) => {
  await page.goto("/registrer");
  await page.getByLabel("E-post").fill(`e2e-${randomUUID().slice(0, 12)}@flexpt.test`);
  await page.getByLabel("Passord").fill("hemmelig1");
  await page.getByRole("button", { name: "Registrer" }).click();
  await completeOnboarding(page);
  await expect(page.getByRole("note", { name: "Ny uke" })).toHaveCount(0);
  // Story 2.7: the program card belongs to week 9 of a strength program, never week 1.
  await expect(page.getByRole("note", { name: "Nytt program" })).toHaveCount(0);
});

test("the welcome hint shows once, closes with a ✕ of at least 44 px and stays closed", async ({
  page,
}) => {
  await startDemo(page, "A");
  const hint = page.getByRole("region", { name: "Tips" });
  await expect(hint).toBeVisible();

  const close = hint.getByRole("button", { name: "Lukk tipset" });
  const box = await close.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  await close.click();
  await expect(hint).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Uke" })).toBeVisible();
  await expect(hint).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Hovedmeny" })
    .getByRole("link", { name: "Profil" })
    .click();
  await page
    .getByRole("navigation", { name: "Hovedmeny" })
    .getByRole("link", { name: "Uke" })
    .click();
  await expect(hint).toHaveCount(0);
});

test("a session that is not yours, or does not exist, shows «Fant ikke økta»", async ({ page }) => {
  await startDemo(page, "A");

  await page.goto("/uke/00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { level: 1, name: "Fant ikke økta" })).toBeVisible();
  await expect(page.locator("main ol")).toHaveCount(0);

  // A path that is not an id is the same page, not an error.
  await page.goto("/uke/ikke-en-id");
  await expect(page.getByRole("heading", { level: 1, name: "Fant ikke økta" })).toBeVisible();
});

// Reduced motion is checked for the whole app in theme.spec.ts.
test("Uke works at 320 px and 200 % text without sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await startDemo(page, "C");
  await page.addStyleTag({ content: "html { font-size: 200%; }" });

  expect(await scrollsSideways(page)).toBe(false);
  await expect(page.getByRole("heading", { level: 1, name: "Uke" })).toBeVisible();
  for (const row of await dayRows(page).all()) {
    const box = await row.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
  }
});

test.describe("axe finds no WCAG 2.2 AA violations on Uke and a session", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`in ${theme}`, async ({ page, baseURL }) => {
      await page.context().addCookies([{ name: "theme", value: theme, url: baseURL }]);
      const scan = () =>
        new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();

      await startDemo(page, "A");
      await scrollToEnd(page);
      expect((await scan()).violations, `/uke ${theme}`).toEqual([]);

      // The demo has a whole week, so profile A always has a Fullkropp session to open.
      await page
        .getByRole("link", { name: /Fullkropp/ })
        .first()
        .click();
      await expect(page.getByRole("heading", { level: 1, name: "Fullkropp" })).toBeVisible();
      expect((await scan()).violations, `session ${theme}`).toEqual([]);
    });
  }
});
