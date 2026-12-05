// Runs only in the "mobile" project (Pixel 7).
import type { Page } from "@playwright/test";
import { SSD, addToCartFromPdp, buyBox, expect, expectedTotals, headerCartLink, hydrated, parseDigits, pdpPath, test, BUTTON_ADD } from "./support";

async function expectNoHorizontalOverflow(page: Page, where: string) {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(m.scrollWidth, `${where}: scrollWidth ${m.scrollWidth} > innerWidth ${m.innerWidth}`).toBeLessThanOrEqual(m.innerWidth);
}

test.describe("mobile (Pixel 7)", () => {
  test("product -> cart flow without horizontal overflow", async ({ page }) => {
    await page.goto(pdpPath(SSD));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(SSD.titleFa as string);
    await expectNoHorizontalOverflow(page, "PDP");

    const add = buyBox(page).getByRole("button", { name: BUTTON_ADD });
    await add.scrollIntoViewIfNeeded();
    await expect(add).toBeEnabled();
    await hydrated(add);
    await add.click();
    await expect(headerCartLink(page)).toHaveAttribute("aria-label", "سبد خرید، 1 کالا");

    await page.goto("/cart");
    await expect(page.getByRole("link", { name: SSD.titleFa as string })).toBeVisible();
    const expected = expectedTotals([{ priceUsd: SSD.priceUsd, qty: 1 }]);
    const summary = page.getByRole("complementary");
    await expect(summary.getByText("قیمت قطعی محاسبه‌شده توسط کاروان")).toBeVisible();
    const total = summary.getByText("مبلغ قابل پرداخت").locator("xpath=following-sibling::p[1]");
    expect(parseDigits(await total.innerText())).toBe(expected.totalToman);
    await expectNoHorizontalOverflow(page, "cart");
  });

  test("home, checkout step 1 and track do not overflow", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "کاروان — صفحه اصلی" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expectNoHorizontalOverflow(page, "home");

    await addToCartFromPdp(page, SSD);
    await page.goto("/checkout");
    await expect(page.getByRole("heading", { level: 1, name: "تسویه حساب" })).toBeVisible();
    await expectNoHorizontalOverflow(page, "checkout");

    await page.goto("/track");
    await expect(page.getByRole("heading", { level: 1, name: "رهگیری سفارش" })).toBeVisible();
    await expectNoHorizontalOverflow(page, "track");
  });
});
