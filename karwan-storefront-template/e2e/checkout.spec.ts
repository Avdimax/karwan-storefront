import { SSD, addToCartFromPdp, expect, expectedTotals, hydrated, parseDigits, test } from "./support";

const EMAIL = "e2e-buyer@example.com";
const CODE_RE = /^KRW-[A-HJ-NP-Z2-9]{6}$/;

test.describe("checkout and tracking", () => {
  test("cart -> checkout -> review -> order code -> /track finds it", async ({ page }) => {
    await addToCartFromPdp(page, SSD);
    await page.goto("/cart");
    await page.getByRole("link", { name: /ادامه و ثبت سفارش/ }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByRole("heading", { level: 1, name: "تسویه حساب" })).toBeVisible();

    // step 1: receiver details
    const email = page.getByLabel("ایمیل");
    await hydrated(email);
    await email.fill(EMAIL);
    await page.getByLabel("نام و نام خانوادگی گیرنده").fill("علی رضایی");
    await page.getByLabel("شهر").selectOption("اصفهان");
    await page.getByLabel("نشانی").fill("خیابان چهارباغ، پلاک ۱۲، واحد ۳");
    await page.getByRole("button", { name: /بازبینی سفارش/ }).click();

    // step 2: review (server-quoted line + receiver summary)
    await expect(page.getByText("علی رضایی · اصفهان")).toBeVisible();
    await expect(page.getByText(SSD.titleFa as string)).toBeVisible();
    const toPay = page.getByRole("button", { name: /ادامه به پرداخت/ });
    await expect(toPay).toBeEnabled(); // enabled only once /api/quote returned ok
    await toPay.click();

    // step 3: place order; the button shows the server-computed amount
    const expected = expectedTotals([{ priceUsd: SSD.priceUsd, qty: 1 }]);
    const pay = page.getByRole("button", { name: /^پرداخت/ });
    expect(parseDigits(await pay.innerText())).toBe(expected.totalToman);
    await pay.click();

    await expect(page.getByRole("heading", { level: 1, name: "سفارش شما ثبت شد" })).toBeVisible();
    const codeEl = page.getByText(CODE_RE);
    await expect(codeEl).toBeVisible();
    const code = (await codeEl.innerText()).trim();

    // cart was cleared by checkout
    await expect(page.locator("header").getByRole("link", { name: /^سبد خرید، 0 کالا$/ })).toBeVisible();

    // /track with matching email
    await page.goto("/track");
    const codeInput = page.getByLabel("کد سفارش");
    await hydrated(codeInput);
    await codeInput.fill(code);
    await page.getByLabel("ایمیل ثبت‌شده در سفارش").fill(EMAIL);
    await page.getByRole("button", { name: "رهگیری" }).click();
    await expect(page.getByText(code, { exact: true })).toBeVisible();
    await expect(page.getByText("در انتظار پرداخت").first()).toBeVisible();
    await expect(page.getByText(/علی رضایی/)).toBeVisible();
    await expect(page.getByText(SSD.titleFa as string, { exact: false })).toBeVisible();
    // total on the tracking page equals the quoted total
    const trackTotal = page.getByText("مبلغ کل").locator("xpath=following-sibling::span[1]");
    expect(parseDigits(await trackTotal.innerText())).toBe(expected.totalToman);
  });

  test("tracking with the wrong email shows the not-found message", async ({ page, request, ip }) => {
    // create an order through the API so this test is independent of the UI flow
    const res = await request.post("/api/orders", {
      headers: { "x-forwarded-for": ip },
      data: {
        email: "owner@example.com",
        receiver: "صاحب سفارش",
        address: "تهران، خیابان ولیعصر، پلاک ۱",
        city: "تهران",
        items: [{ store: SSD.store, externalId: SSD.externalId, qty: 1 }],
      },
    });
    expect(res.status()).toBe(200);
    const { code } = await res.json();
    expect(code).toMatch(CODE_RE);

    await page.goto(`/track?code=${code}`);
    const emailInput = page.getByLabel("ایمیل ثبت‌شده در سفارش");
    await hydrated(emailInput);
    await emailInput.fill("someone-else@example.com");
    await page.getByRole("button", { name: "رهگیری" }).click();
    await expect(page.getByText("سفارشی با این کد و ایمیل پیدا نشد.")).toBeVisible();
    await expect(page.getByText("محتویات سفارش")).toBeHidden();

    // and the right email does find it (same code, prefilled from ?code=)
    await emailInput.fill("owner@example.com");
    await page.getByRole("button", { name: "رهگیری" }).click();
    await expect(page.getByText("محتویات سفارش")).toBeVisible();
  });
});
