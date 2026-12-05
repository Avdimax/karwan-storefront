import {
  EARBUDS,
  MOUSE,
  SSD,
  addToCartFromPdp,
  expect,
  expectedTotals,
  faDigits,
  headerCartLink,
  hydrated,
  parseDigits,
  test,
} from "./support";

const QUOTED = "قیمت قطعی محاسبه‌شده توسط کاروان";

test.describe("cart", () => {
  test("add -> badge -> /cart with server quote, qty +/-, remove", async ({ page }) => {
    await page.goto("/");
    await expect(headerCartLink(page)).toHaveAttribute("aria-label", "سبد خرید، 0 کالا");

    const quoteReq = page.waitForResponse((r) => r.url().endsWith("/api/quote") && r.request().method() === "POST");
    await addToCartFromPdp(page, SSD);
    await page.getByRole("link", { name: /^سبد خرید، 1 کالا$/ }).click();
    await expect(page).toHaveURL(/\/cart$/);

    await expect(page.getByRole("heading", { level: 1 })).toContainText(`(${faDigits(1)})`);
    await expect(page.getByRole("link", { name: SSD.titleFa as string })).toBeVisible();

    // the cart asked the server for a quote, and its total is what is displayed
    const quote = await (await quoteReq).json();
    const one = expectedTotals([{ priceUsd: SSD.priceUsd, qty: 1 }]);
    expect(quote.ok).toBe(true);
    expect(quote.totalToman).toBe(one.totalToman);
    expect(quote.fx.usdIrr).toBe(2900000);

    const summary = page.getByRole("complementary");
    const total = summary.getByText("مبلغ قابل پرداخت").locator("xpath=following-sibling::p[1]");
    await expect(summary.getByText(QUOTED)).toBeVisible();
    await expect.poll(async () => parseDigits(await total.innerText())).toBe(one.totalToman);

    // qty + -> new server quote for 2 units
    const inc = page.getByRole("button", { name: "زیاد کردن تعداد" });
    await hydrated(inc);
    await inc.click();
    const two = expectedTotals([{ priceUsd: SSD.priceUsd, qty: 2 }]);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`(${faDigits(2)})`);
    await expect.poll(async () => parseDigits(await total.innerText())).toBe(two.totalToman);
    await expect(summary.getByText(QUOTED)).toBeVisible();
    await expect(headerCartLink(page)).toHaveAttribute("aria-label", "سبد خرید، 2 کالا");

    // qty - -> back to 1
    await page.getByRole("button", { name: "کم کردن تعداد" }).click();
    await expect.poll(async () => parseDigits(await total.innerText())).toBe(one.totalToman);
    await expect(headerCartLink(page)).toHaveAttribute("aria-label", "سبد خرید، 1 کالا");

    // remove -> empty state, badge back to 0
    await page.getByRole("button", { name: "حذف از سبد" }).click();
    await expect(page.getByText("سبد خرید شما خالی است")).toBeVisible();
    await expect(headerCartLink(page)).toHaveAttribute("aria-label", "سبد خرید، 0 کالا");
  });

  test("two stores in one cart are quoted together", async ({ page }) => {
    await addToCartFromPdp(page, SSD);
    await addToCartFromPdp(page, EARBUDS);
    await page.goto("/cart");
    const expected = expectedTotals([
      { priceUsd: SSD.priceUsd, qty: 1 },
      { priceUsd: EARBUDS.priceUsd, qty: 1 },
    ]);
    const summary = page.getByRole("complementary");
    const total = summary.getByText("مبلغ قابل پرداخت").locator("xpath=following-sibling::p[1]");
    await expect(summary.getByText(QUOTED)).toBeVisible();
    await expect.poll(async () => parseDigits(await total.innerText())).toBe(expected.totalToman);
    await expect(page.getByRole("link", { name: EARBUDS.titleFa as string })).toBeVisible();
  });

  test("cart survives a reload (localStorage)", async ({ page }) => {
    await addToCartFromPdp(page, MOUSE, 2);
    await page.goto("/cart");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`(${faDigits(2)})`);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`(${faDigits(2)})`);
  });
});
