import type { Page } from "@playwright/test";

/**
 * Scrolls to the end of the page before an axe scan of a screen with the tab bar.
 *
 * The tab bar is sticky at the bottom, so at the top of a long page some content lies under it
 * until the user scrolls. axe's target-size rule counts a link that lies mostly under the bar as
 * too small. Which card lands there depends on the week shown, so the scan failed on some dates
 * only (30.11.2026: a card on Uke with 19.6 px showing). At the end of the page the bar sits in
 * its own place in the flow and covers nothing, so the scan checks the targets themselves.
 */
export async function scrollToEnd(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
}
