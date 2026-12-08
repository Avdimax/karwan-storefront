import type { APIRequestContext, Page } from "@playwright/test";
import {
  SSD,
  ZARINPAL_ORIGIN,
  addToCartFromPdp,
  expect,
  expectedTotals,
  hydrated,
  test,
} from "./support";

const EMAIL = "pay-buyer@example.com";
const TOTALS = expectedTotals([{ priceUsd: SSD.priceUsd, qty: 1 }]);

async function createOrder(request: APIRequestContext, ip: string, email = EMAIL): Promise<string> {
  const res = await request.post("/api/orders", {
    headers: { "x-forwarded-for": ip },
    data: {
      email,
      receiver: "خریدار آزمایشی",
      address: "تهران، خیابان ولیعصر، پلاک ۱",
      city: "تهران",
      items: [{ store: SSD.store, externalId: SSD.externalId, qty: 1 }],
    },
  });
  expect(res.status()).toBe(200);
  const json = await res.json();
  expect(json.paymentsAvailable).toBe(true);
  return json.code;
}

async function orderJson(request: APIRequestContext, ip: string, code: string, email = EMAIL) {
  const res = await request.get(`/api/orders?code=${code}&email=${encodeURIComponent(email)}`, {
    headers: { "x-forwarded-for": ip },
  });
  expect(res.status()).toBe(200);
  return res.json();
}

async function gatewayState(request: APIRequestContext, authority: string) {
  const res = await request.get(`${ZARINPAL_ORIGIN}/__test/state/${authority}`);
  expect(res.status()).toBe(200);
  return res.json() as Promise<{ amount: number; paid: boolean; verifyCalls: number; refId: number | null }>;
}

const authorityOf = (url: string) => new URL(url).pathname.split("/").pop() as string;

/** /track lookup, then the "pay now" button -> fake gateway page. */
async function payFromTrack(page: Page, code: string, email = EMAIL) {
  await page.goto(`/track?code=${code}`);
  const emailInput = page.getByLabel("ایمیل ثبت‌شده در سفارش");
  await hydrated(emailInput);
  await emailInput.fill(email);
  await page.getByRole("button", { name: "رهگیری" }).click();
  const pay = page.getByRole("button", { name: "پرداخت با زرین‌پال" });
  await expect(pay).toBeVisible();
  await pay.click();
  await page.waitForURL(`${ZARINPAL_ORIGIN}/pg/StartPay/*`);
}

test.describe("ZarinPal payments (fake gateway)", () => {
  test("checkout -> pay -> callback -> order is PAID with the reference number on /track", async ({ page, request, ip }) => {
    await addToCartFromPdp(page, SSD);
    await page.goto("/checkout");
    const email = page.getByLabel("ایمیل");
    await hydrated(email);
    await email.fill(EMAIL);
    await page.getByLabel("نام و نام خانوادگی گیرنده").fill("علی رضایی");
    await page.getByLabel("نشانی").fill("خیابان چهارباغ، پلاک ۱۲، واحد ۳");
    await page.getByRole("button", { name: /بازبینی سفارش/ }).click();
    const toPay = page.getByRole("button", { name: /ادامه به پرداخت/ });
    await expect(toPay).toBeEnabled();
    await toPay.click();
    await page.getByRole("button", { name: /^پرداخت/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "سفارش شما ثبت شد" })).toBeVisible();
    const code = (await page.getByText(/^KRW-[A-Z0-9]{6}$/).innerText()).trim();

    // pay button -> gateway; the gateway was asked for exactly the server-side total (Rials)
    await page.getByRole("button", { name: "پرداخت با زرین‌پال" }).click();
    await page.waitForURL(`${ZARINPAL_ORIGIN}/pg/StartPay/*`);
    const authority = authorityOf(page.url());
    expect(Number(await page.getByTestId("fake-amount").innerText())).toBe(TOTALS.totalIrr);

    await page.locator("#pay-ok").click();
    await expect(page).toHaveURL(/\/payments\/callback\?Authority=.+&Status=OK/);
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت با موفقیت انجام شد" })).toBeVisible();
    const ref = (await page.getByTestId("ref-id").innerText()).trim();
    expect(ref).toMatch(/^\d{6,}$/);
    expect((await gatewayState(request, authority)).refId).toBe(Number(ref));

    // /track shows PAID, the reference number, and no pay button any more
    await page.getByRole("link", { name: "رهگیری سفارش" }).click();
    const emailInput = page.getByLabel("ایمیل ثبت‌شده در سفارش");
    await hydrated(emailInput);
    await emailInput.fill(EMAIL);
    await page.getByRole("button", { name: "رهگیری" }).click();
    await expect(page.getByText("پرداخت شما تأیید شد و سفارش در صف خرید قرار گرفت.").first()).toBeVisible();
    await expect(page.getByTestId("track-ref-id")).toHaveText(ref);
    await expect(page.getByRole("button", { name: "پرداخت با زرین‌پال" })).toBeHidden();

    const o = await orderJson(request, ip, code);
    expect(o.status).toBe("PAID");
    expect(o.payment).toEqual({ refId: ref });
    // public lookup exposes nothing else about the payment
    expect(JSON.stringify(o)).not.toMatch(/authority|cardPan|603799|card_/i);
  });

  test("cancelled payment keeps the order PENDING_PAYMENT and retrying works", async ({ page, request, ip }) => {
    const code = await createOrder(request, ip);
    await payFromTrack(page, code);
    await page.locator("#pay-nok").click();
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت لغو شد" })).toBeVisible();
    expect((await orderJson(request, ip, code)).status).toBe("PENDING_PAYMENT");

    // retry button -> /track -> pay again -> success
    await page.getByRole("link", { name: "تلاش دوباره برای پرداخت" }).click();
    await expect(page).toHaveURL(new RegExp(`/track\\?code=${code}`));
    const emailInput = page.getByLabel("ایمیل ثبت‌شده در سفارش");
    await hydrated(emailInput);
    await emailInput.fill(EMAIL);
    await page.getByRole("button", { name: "رهگیری" }).click();
    await page.getByRole("button", { name: "پرداخت با زرین‌پال" }).click();
    await page.waitForURL(`${ZARINPAL_ORIGIN}/pg/StartPay/*`);
    await page.locator("#pay-ok").click();
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت با موفقیت انجام شد" })).toBeVisible();
    expect((await orderJson(request, ip, code)).status).toBe("PAID");
  });

  test("callback replay is idempotent: still success, one PAID event, no second verify", async ({ page, request, ip }) => {
    const code = await createOrder(request, ip);
    await payFromTrack(page, code);
    const authority = authorityOf(page.url());
    await page.locator("#pay-ok").click();
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت با موفقیت انجام شد" })).toBeVisible();
    const ref = (await page.getByTestId("ref-id").innerText()).trim();
    const callbackUrl = page.url();

    for (let i = 0; i < 2; i++) {
      await page.goto(callbackUrl);
      await expect(page.getByRole("heading", { level: 1, name: "پرداخت با موفقیت انجام شد" })).toBeVisible();
      await expect(page.getByTestId("ref-id")).toHaveText(ref);
    }
    await page.reload();
    await expect(page.getByTestId("ref-id")).toHaveText(ref);

    const o = await orderJson(request, ip, code);
    expect(o.status).toBe("PAID");
    expect(o.timeline.filter((t: { status: string }) => t.status === "PAID")).toHaveLength(1);
    expect((await gatewayState(request, authority)).verifyCalls).toBe(1);

    // a late NOK for an already paid attempt must not undo it
    await page.goto(callbackUrl.replace("Status=OK", "Status=NOK"));
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت با موفقیت انجام شد" })).toBeVisible();
    expect((await orderJson(request, ip, code)).status).toBe("PAID");
  });

  test("tampered callbacks fail: unknown authority, forged Status=OK without paying", async ({ page, request, ip }) => {
    // unknown / malformed authority
    for (const a of ["A000000000000000000000000000000000000", "x' OR 1=1 --", ""]) {
      await page.goto(`/payments/callback?Authority=${encodeURIComponent(a)}&Status=OK`);
      await expect(page.getByRole("heading", { level: 1, name: "پرداخت پیدا نشد" })).toBeVisible();
    }
    await page.goto("/payments/callback");
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت پیدا نشد" })).toBeVisible();

    // real authority, but the buyer never paid at the gateway
    const code = await createOrder(request, ip);
    await payFromTrack(page, code);
    const gatewayUrl = page.url();
    const authority = authorityOf(gatewayUrl);
    await page.goto(`/payments/callback?Authority=${authority}&Status=OK`);
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت تأیید نشد" })).toBeVisible();
    expect((await orderJson(request, ip, code)).status).toBe("PENDING_PAYMENT");
    expect((await orderJson(request, ip, code)).payment).toBeNull();

    // the genuine payment of that same attempt is still honoured afterwards (verify is the only authority)
    await page.goto(gatewayUrl);
    await page.locator("#pay-ok").click();
    await expect(page.getByRole("heading", { level: 1, name: "پرداخت با موفقیت انجام شد" })).toBeVisible();
    expect((await orderJson(request, ip, code)).status).toBe("PAID");
  });

  test("start API: amount is never taken from the client, wrong email / paid orders are refused", async ({ request, ip }) => {
    const code = await createOrder(request, ip);
    const h = { "x-forwarded-for": ip };

    const bad = await request.post("/api/payments/start", { headers: h, data: { code, email: "intruder@example.com" } });
    expect(bad.status()).toBe(404);
    const missing = await request.post("/api/payments/start", { headers: h, data: { code } });
    expect(missing.status()).toBe(400);

    const ok = await request.post("/api/payments/start", { headers: h, data: { code, email: EMAIL, amount: 1, amountIrr: 10000, totalIrr: 1 } });
    expect(ok.status()).toBe(200);
    const { url } = await ok.json();
    expect(url).toContain(`${ZARINPAL_ORIGIN}/pg/StartPay/`);
    expect((await gatewayState(request, authorityOf(url))).amount).toBe(TOTALS.totalIrr);

    // pay it, then starting again is refused (order is no longer PENDING_PAYMENT)
    await request.get(`${ZARINPAL_ORIGIN}/pg/test/pay/${authorityOf(url)}?result=ok`, { maxRedirects: 0 }).catch(() => {});
    const cb = await request.get(`/payments/callback?Authority=${authorityOf(url)}&Status=OK`, { headers: h });
    expect(cb.status()).toBe(200);
    expect((await orderJson(request, ip, code)).status).toBe("PAID");
    const again = await request.post("/api/payments/start", { headers: h, data: { code, email: EMAIL } });
    expect(again.status()).toBe(409);
  });
});
