import { BUTTON_ADD, EARBUDS, SSD, USD_IRR, buyBox, expect, expectedTotals, parseDigits, pdpPath, test } from "./support";

test.describe("product page", () => {
  test("shows title, landed Toman price, breadcrumb and an enabled add-to-cart", async ({ page }) => {
    await page.goto(pdpPath(SSD));

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(SSD.titleFa as string);
    await expect(page.getByText(SSD.title, { exact: true }).first()).toBeVisible();

    // breadcrumb: home > store > product
    const crumbs = page.getByRole("navigation", { name: "مسیر" });
    await expect(crumbs.getByRole("link", { name: "خانه" })).toBeVisible();
    await expect(crumbs.getByRole("link", { name: "آمازون" })).toBeVisible();
    await expect(crumbs.getByText(SSD.titleFa as string)).toBeVisible();

    // landed price in Toman = server-side landed-cost model x seeded FX rate
    const expected = expectedTotals([{ priceUsd: SSD.priceUsd, qty: 1 }]);
    expect(expected.totalToman).toBe(Math.round((118.07 * USD_IRR) / 10)); // 89.99 + 7.20 + 14.58 + 6.30
    const price = page.getByText("قیمت تمام‌شده تا درِ خانه").locator("xpath=following-sibling::p[1]");
    await expect(price).toContainText("تومان");
    expect(parseDigits(await price.innerText())).toBe(expected.totalToman);
    await expect(page.getByText("$89.99").first()).toBeVisible();

    const add = buyBox(page).getByRole("button", { name: BUTTON_ADD });
    await expect(add).toBeVisible();
    await expect(add).toBeEnabled();
  });

  test("AliExpress product renders with its store crumb", async ({ page }) => {
    await page.goto(pdpPath(EARBUDS));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(EARBUDS.titleFa as string);
    await expect(page.getByRole("navigation", { name: "مسیر" }).getByRole("link", { name: "علی‌اکسپرس" })).toBeVisible();
    await expect(buyBox(page).getByRole("button", { name: BUTTON_ADD })).toBeEnabled();
  });

  test("unknown id on a cached store is a 404, not a simulated product", async ({ page }) => {
    const res = await page.goto("/product/amazon/B0DOESNOTEXIST");
    expect(res?.status()).toBe(404);
  });
});
