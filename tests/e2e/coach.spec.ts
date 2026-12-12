import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Story 4.1: the coach chat (FR9, UX-DR22). A demo user always gets the Demo provider, so these
// tests need no API key; the Live provider's failures are covered in tests/coach.

const DEMO_REPLY =
  "I demomodus svarer coachen med innspilte svar, og denne meldingen har ikke noe innspilt svar. Planen din er uendret. Prøv for eksempel «Jeg er sliten i dag», «Jeg er borte i helga», «Jeg har bare 30 minutter i dag» eller «Jeg er på reise uten treningssenter».";

async function startDemo(page: Page, key: "B" | "D" = "B") {
  await page.goto("/logg-inn");
  await page.getByRole("link", { name: "Prøv demo" }).click();
  await page.getByRole("button", { name: new RegExp(`^Profil ${key}\\b`) }).click();
  await expect(page).toHaveURL(/\/uke$/);
}

const tabBar = (page: Page) => page.getByRole("navigation", { name: "Hovedmeny" });

async function openCoach(page: Page) {
  await tabBar(page).getByRole("link", { name: "Coach" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Coach" })).toBeVisible();
}

const chatLog = (page: Page) => page.getByRole("log", { name: "Samtale med coachen" });

test("a demo user sends a message and gets the recorded demo reply", async ({ page }) => {
  await startDemo(page);
  await openCoach(page);

  await page.getByLabel("Melding til coachen").fill("Hva synes du om knebøy?");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(chatLog(page).getByText("Hva synes du om knebøy?")).toBeVisible();
  await expect(chatLog(page).getByText(DEMO_REPLY)).toBeVisible();
  await expect(page.getByLabel("Melding til coachen")).toHaveValue("");

  // The chat is stored: it is still there after a reload.
  await page.reload();
  await expect(chatLog(page).getByText("Hva synes du om knebøy?")).toBeVisible();
  await expect(chatLog(page).getByText(DEMO_REPLY)).toBeVisible();
});

test("the text in the field is kept when switching tabs", async ({ page }) => {
  await startDemo(page);
  await openCoach(page);
  await page.getByLabel("Melding til coachen").fill("Jeg kan ikke onsdag");

  await tabBar(page).getByRole("link", { name: "Uke" }).click();
  await expect(page).toHaveURL(/\/uke$/);
  await openCoach(page);

  await expect(page.getByLabel("Melding til coachen")).toHaveValue("Jeg kan ikke onsdag");
});

test("an empty message shows a message under the field and sends nothing", async ({ page }) => {
  await startDemo(page);
  await openCoach(page);
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText("Skriv en melding til coachen.")).toBeVisible();
  await expect(page.getByLabel("Melding til coachen")).toHaveAttribute("aria-invalid", "true");
  await expect(chatLog(page).getByText(DEMO_REPLY)).toHaveCount(0);
});

test("Coach works at 320 px and 200 % text without sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await startDemo(page);
  await openCoach(page);
  await page.getByLabel("Melding til coachen").fill("Hei");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(chatLog(page).getByText(DEMO_REPLY)).toBeVisible();
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(sideways).toBe(false);
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no WCAG 2.2 AA violations on Coach in ${theme}`, async ({ page, baseURL }) => {
    await page.context().addCookies([{ name: "theme", value: theme, url: baseURL }]);
    await startDemo(page);
    await openCoach(page);
    await page.getByLabel("Melding til coachen").fill("Hei");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(chatLog(page).getByText(DEMO_REPLY)).toBeVisible();
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(scan.violations, theme).toEqual([]);
  });
}

test("the time-limited session scenario shows a proposal card with only the changes", async ({
  page,
}) => {
  // Profile D runs Mon, Wed, Fri and Sun, so there is always a run today or later this week to
  // reduce (R8); the seeded runs before today are logged and stay as they are.
  await startDemo(page, "D");
  await openCoach(page);
  await page.getByLabel("Melding til coachen").fill("Må bli ferdig på 40 min i dag");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(chatLog(page).getByText("Greit! Her er et forslag:")).toBeVisible();
  const card = page.getByRole("region", { name: "Forslag: endringer" });
  await expect(card).toBeVisible();
  await expect(card.getByRole("listitem")).toHaveCount(1);
  await expect(card.getByRole("listitem").first()).toContainText(/km → .* km$/);

  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(scan.violations).toEqual([]);

  // The card is stored with the chat.
  await page.reload();
  await expect(page.getByRole("region", { name: "Forslag: endringer" })).toBeVisible();
});

test("an approved proposal changes the week plan, and a rejected one does not", async ({
  page,
}) => {
  // Story 4.3: demo profile D always has a run today or later to reduce (see above).
  await startDemo(page, "D");
  await openCoach(page);
  const send = async () => {
    await page.getByLabel("Melding til coachen").fill("Må bli ferdig på 40 min i dag");
    await page.getByRole("button", { name: "Send" }).click();
  };

  // Rejected: the muted line, and the plan keeps its distance.
  await send();
  const first = page.getByRole("region", { name: "Forslag: endringer" }).last();
  const line = (await first.getByRole("listitem").first().textContent()) ?? "";
  const [before, after] = line.split("→").map((part) => part.match(/\d+,\d km/)?.[0] ?? "");
  expect(before).not.toBe("");
  expect(after).not.toBe("");
  await first.getByRole("button", { name: "Avvis" }).click();
  await expect(page.getByText("Avvist. Planen er uendret.")).toBeVisible();

  // Approved: «Godkjent ✓», the lines kept, and «Se dagens økt».
  await send();
  const card = page.getByRole("region", { name: "Forslag: endringer" }).last();
  await card.getByRole("button", { name: "Godkjenn" }).click();
  await expect(card.getByRole("status")).toHaveText("Godkjent ✓");
  await expect(card.getByRole("listitem").first()).toHaveText(line);
  await expect(card.getByRole("button", { name: "Godkjenn" })).toHaveCount(0);
  await expect(card.getByRole("link", { name: "Se dagens økt" })).toBeVisible();

  // Uke shows the new version, with no change marker (FR15).
  await tabBar(page).getByRole("link", { name: "Uke" }).click();
  await expect(page).toHaveURL(/\/uke$/);
  await expect(page.getByText(after, { exact: false }).first()).toBeVisible();
});

test("chest pain gets the fixed medical reply and no swap question", async ({ page }) => {
  // Story 4.4: caught in code before any provider (AD-11, R11).
  await startDemo(page);
  await openCoach(page);
  await page.getByLabel("Melding til coachen").fill("Jeg har brystsmerter");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(
    chatLog(page).getByText(
      "Vi kan beklageligvis ikke bistå med medisinsk rådgivning. Anbefaler deg å ta kontakt med legen eller annen hjelp for videre oppfølging. Ved akutte symptomer, ring 113.",
    ),
  ).toBeVisible();
  await expect(page.getByText("Vil du bytte øvelse?")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Forslag: endringer" })).toHaveCount(0);

  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(scan.violations).toEqual([]);
});

test("knee pain gets the fixed reply, the swap question, and «Ja, bytt» gives a proposal", async ({
  page,
}) => {
  // Story 4.4, from the Epic 4 code review. Profile B trains full body Monday to Saturday, so a
  // leg exercise is always still to come, except on Sunday, when the week has no session left.
  const osloDay = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Oslo",
    weekday: "short",
  }).format(new Date());
  test.skip(osloDay === "Sun", "Profile B has no session left on Sunday");

  await startDemo(page, "B");
  await openCoach(page);
  await page.getByLabel("Melding til coachen").fill("Det gjør vondt i kneet");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(chatLog(page).getByText("Vil du bytte øvelse?")).toBeVisible();
  await page.getByRole("button", { name: "Ja, bytt" }).click();

  await expect(chatLog(page).getByText("Du svarte: Ja, bytt")).toBeVisible();
  const card = page.getByRole("region", { name: "Forslag: endringer" });
  await expect(card.getByRole("listitem").first()).toContainText("→");
  await expect(card.getByRole("button", { name: "Godkjenn" })).toBeVisible();
});

test("the out-of-energy scenario (Appendix C, profile D) shows a proposal card", async ({
  page,
}) => {
  // Story 4.5: a second recorded scenario end to end. D always has a run today or later.
  await startDemo(page, "D");
  await openCoach(page);
  await page.getByLabel("Melding til coachen").fill("Jeg er helt tom for energi i dag");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(
    chatLog(page).getByText("Takk for at du sier fra. Her er et forslag:"),
  ).toBeVisible();
  const card = page.getByRole("region", { name: "Forslag: endringer" });
  await expect(card.getByRole("listitem").first()).toContainText(/km → .* km$/);
  await expect(card.getByRole("button", { name: "Godkjenn" })).toBeVisible();
});
