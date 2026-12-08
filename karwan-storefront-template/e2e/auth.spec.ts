import type { APIRequestContext } from "@playwright/test";
import {
  ORIGIN_HEADERS,
  adoptSession,
  latestCode,
  newApi,
  placeOrder,
  post,
  sessionCookie,
  signInApi,
  signInUi,
  smsMessages,
  testDb,
  uniquePhone,
} from "./auth-support";
import { SSD, addToCartFromPdp, expect, hydrated, test } from "./support";

const REQ = "/api/auth/otp/request";
const VERIFY = "/api/auth/otp/verify";
const toFa = (s: string) => s.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]!);

const me = async (api: APIRequestContext) => (await (await api.get("/api/auth/me")).json()).customer;

test.afterAll(async () => {
  await testDb().$disconnect();
});

test.describe("sign-in by SMS code", () => {
  test("sign up with Persian digits, land on /account, session cookie is hardened, log out, log in again", async ({ page, request }) => {
    const phone = uniquePhone();
    await signInUi(page, request, phone, undefined, toFa(phone)); // Persian digits typed into the phone field

    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByTestId("account-phone")).toContainText(toFa(`${phone.slice(0, 4)}***${phone.slice(-4)}`));
    await expect(page.getByTestId("header-customer")).toBeVisible();
    await expect(page.getByTestId("header-account")).toHaveAttribute("href", "/account");

    const cookie = (await page.context().cookies()).find((c) => c.name === "karwan_session")!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
    expect(cookie.secure).toBe(true); // e2e runs a production build
    expect(cookie.expires * 1000 - Date.now()).toBeGreaterThan(29 * 24 * 3600 * 1000);
    expect(cookie.value).not.toMatch(/^\d+\./); // not the admin-style signed value; an opaque random token

    // the database stores a hash, never the token (or the code)
    const sessions = await testDb().customerSession.findMany({ where: { customer: { phone } } });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.tokenHash).not.toContain(cookie.value);
    const otp = await testDb().otpCode.findFirstOrThrow({ where: { phone } });
    expect(otp.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(otp.consumedAt).not.toBeNull();

    // log out through the UI
    await page.getByRole("button", { name: "خروج از حساب" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("header-account")).toHaveAttribute("href", "/login");
    await expect(page.getByTestId("header-account")).toContainText("سلام، وارد شوید");
    expect(await testDb().customerSession.count({ where: { customer: { phone } } })).toBe(0);

    // second login (existing customer) with Latin digits; same single Customer row
    await testDb().otpCode.updateMany({ where: { phone }, data: { createdAt: new Date(Date.now() - 120_000) } }); // skip the 60 s resend cooldown
    await signInUi(page, request, phone);
    await expect(page).toHaveURL(/\/account$/);
    expect(await testDb().customer.count({ where: { phone } })).toBe(1);
    const second = (await page.context().cookies()).find((c) => c.name === "karwan_session")!;
    expect(second.value).not.toBe(cookie.value); // new token on every login
  });

  test("the code never appears in API responses and known/unknown phones look identical", async () => {
    const known = await signInApi();
    const knownPhone = known.phone;
    await testDb().otpCode.updateMany({ where: { phone: knownPhone }, data: { createdAt: new Date(Date.now() - 120_000) } }); // skip the resend cooldown
    const api = await newApi();
    const a = await post(api, REQ, { phone: uniquePhone() });
    const aBody = await a.text();
    const b = await post(api, REQ, { phone: knownPhone });
    const bBody = await b.text();
    expect(a.status()).toBe(200);
    expect(b.status()).toBe(200);
    expect(JSON.parse(aBody)).toEqual(JSON.parse(bBody));
    const code = await latestCode(api, knownPhone, 2);
    expect(aBody + bBody).not.toContain(code);
    const v = await post(api, VERIFY, { phone: knownPhone, code });
    expect(await v.text()).not.toContain(code);
    // failures look the same for an unknown phone and a known one
    const x = await post(api, VERIFY, { phone: uniquePhone(), code: "123456" });
    const y = await post(await newApi(), VERIFY, { phone: known.phone, code: "123456" });
    expect(x.status()).toBe(y.status());
    expect((await x.json()).error).toBe((await y.json()).error);
  });

  test("wrong code is rejected; five wrong guesses kill the code, even for the right one", async () => {
    const api = await newApi();
    const phone = uniquePhone();
    await post(api, REQ, { phone });
    const good = await latestCode(api, phone);
    const wrong = good === "000000" ? "111111" : "000000";
    for (let i = 1; i <= 4; i++) {
      const r = await post(api, VERIFY, { phone, code: wrong });
      expect(r.status()).toBe(400);
      expect((await r.json()).reason).toBe("wrong_code");
    }
    const fifth = await post(api, VERIFY, { phone, code: wrong });
    expect(fifth.status()).toBe(400);
    expect((await fifth.json()).reason).toBe("locked");
    const late = await post(api, VERIFY, { phone, code: good });
    expect(late.status()).toBe(400);
    expect(await me(api)).toBeNull();
    // a fresh code works again after the cooldown
    await testDb().otpCode.updateMany({ where: { phone }, data: { createdAt: new Date(Date.now() - 120_000) } });
    expect((await post(api, REQ, { phone })).status()).toBe(200);
    const fresh = await latestCode(api, phone, 2);
    expect((await post(api, VERIFY, { phone, code: fresh })).status()).toBe(200);
  });

  test("expired and replayed codes are rejected", async () => {
    const api = await newApi();
    const phone = uniquePhone();
    await post(api, REQ, { phone });
    const code = await latestCode(api, phone);
    await testDb().otpCode.updateMany({ where: { phone }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const expired = await post(api, VERIFY, { phone, code });
    expect(expired.status()).toBe(400);
    expect(await me(api)).toBeNull();

    // replay: a used code is dead
    const phone2 = uniquePhone();
    await post(api, REQ, { phone: phone2 });
    const code2 = await latestCode(api, phone2);
    expect((await post(api, VERIFY, { phone: phone2, code: code2 })).status()).toBe(200);
    const other = await newApi();
    expect((await post(other, VERIFY, { phone: phone2, code: code2 })).status()).toBe(400);
    expect(await me(other)).toBeNull();
    // the code of another phone does not work for this phone
    const phone3 = uniquePhone();
    await post(other, REQ, { phone: phone3 });
    const code3 = await latestCode(other, phone3);
    expect((await post(other, VERIFY, { phone: phone2, code: code3 })).status()).toBe(400);
  });

  test("a new request invalidates the old code; resend cooldown and hourly cap hold", async () => {
    const api = await newApi();
    const phone = uniquePhone();
    expect((await post(api, REQ, { phone })).status()).toBe(200);
    const first = await latestCode(api, phone);

    const tooSoon = await post(api, REQ, { phone });
    expect(tooSoon.status()).toBe(429);
    expect(Number(tooSoon.headers()["retry-after"])).toBeGreaterThan(0);
    expect((await tooSoon.json()).reason).toBe("cooldown");
    expect(await smsMessages(api, phone)).toHaveLength(1); // no second SMS was sent

    await testDb().otpCode.updateMany({ where: { phone }, data: { createdAt: new Date(Date.now() - 61_000) } });
    expect((await post(api, REQ, { phone })).status()).toBe(200);
    const second = await latestCode(api, phone, 2);
    expect(await testDb().otpCode.count({ where: { phone, consumedAt: null } })).toBe(1); // one active code
    if (first !== second) expect((await post(api, VERIFY, { phone, code: first })).status()).toBe(400);
    expect((await post(api, VERIFY, { phone, code: second })).status()).toBe(200);

    // hourly cap comes from the table, not from process memory
    const capped = uniquePhone();
    const old = new Date(Date.now() - 10 * 60_000);
    await testDb().otpCode.createMany({
      data: Array.from({ length: 5 }, () => ({ phone: capped, codeHash: "x".repeat(64), expiresAt: old, consumedAt: old, createdAt: old })),
    });
    const r = await post(await newApi(), REQ, { phone: capped });
    expect(r.status()).toBe(429);
    expect((await r.json()).reason).toBe("hourly_cap");
  });

  test("login UI: countdown, edit number, wrong code message, Arabic-Indic digits accepted", async ({ page, request }) => {
    const phone = uniquePhone();
    await page.goto("/login");
    const phoneInput = page.getByLabel("شماره موبایل");
    await hydrated(phoneInput);
    await phoneInput.fill("12345");
    await page.getByRole("button", { name: "دریافت کد تأیید" }).click();
    await expect(page.getByText("شماره موبایل معتبر نیست")).toBeVisible();

    await phoneInput.fill(phone.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]!)); // Arabic-Indic digits
    await page.getByRole("button", { name: "دریافت کد تأیید" }).click();
    const codeInput = page.getByLabel("کد تأیید");
    await expect(codeInput).toHaveAttribute("autocomplete", "one-time-code");
    await expect(codeInput).toHaveAttribute("inputmode", "numeric");
    await expect(page.getByTestId("resend-timer")).toBeVisible();
    await expect(page.getByRole("button", { name: /ارسال مجدد کد/ })).toBeDisabled();

    const good = await latestCode(request, phone);
    await codeInput.fill(good === "654321" ? "123456" : "654321");
    await page.getByRole("button", { name: "ورود", exact: true }).click();
    await expect(page.getByText("کد واردشده نادرست یا منقضی شده است.")).toBeVisible();

    // edit number returns to step one
    await page.getByRole("button", { name: "ویرایش شماره" }).click();
    await expect(page.getByLabel("شماره موبایل")).toBeVisible();
  });

  test("SMS delivery failure shows a Persian error and does not lock the phone", async ({ page, request }) => {
    await page.goto("/login");
    const phoneInput = page.getByLabel("شماره موبایل");
    await hydrated(phoneInput);
    await phoneInput.fill("09000000000"); // the fake provider answers this number with "no credit"
    await page.getByRole("button", { name: "دریافت کد تأیید" }).click();
    await expect(page.locator("p[role=alert]")).toContainText("ارسال پیامک ممکن نشد");
    expect(await smsMessages(request, "09000000000")).toHaveLength(0);
    expect(await testDb().otpCode.count({ where: { phone: "09000000000" } })).toBe(0);
  });
});

test.describe("redirects and CSRF", () => {
  test("?next= honours same-site paths only", async ({ page, request }) => {
    // https://evil.example would be unreachable in e2e (and abort); the assertion is where we land.
    for (const next of ["https://evil.example", "//evil.example/x", "/\\evil.example", "javascript:alert(1)"]) {
      const phone = uniquePhone();
      await signInUi(page, request, phone, next);
      await expect(page).toHaveURL(/localhost:\d+\/account$/);
      await page.getByRole("button", { name: "خروج از حساب" }).click();
      await expect(page).toHaveURL(/\/$/);
    }
    const phone = uniquePhone();
    await signInUi(page, request, phone, "/track?code=KRW-ABCDEF");
    await expect(page).toHaveURL(/\/track\?code=KRW-ABCDEF$/);
    // already signed in: /login bounces straight to the (safe) target
    await page.goto("/login?next=https://evil.example");
    await expect(page).toHaveURL(/localhost:\d+\/account$/);
  });

  test("auth POSTs reject cross-site origins and non-JSON bodies", async () => {
    const api = await newApi();
    const phone = uniquePhone();
    const evil = await api.post(REQ, { data: { phone }, headers: { origin: "https://evil.example" } });
    expect(evil.status()).toBe(403);
    const fetchSite = await api.post(REQ, { data: { phone }, headers: { "sec-fetch-site": "cross-site" } });
    expect(fetchSite.status()).toBe(403);
    const form = await api.post(REQ, { form: { phone }, headers: ORIGIN_HEADERS });
    expect(form.status()).toBe(403);
    expect(await smsMessages(api, phone)).toHaveLength(0);
    const { api: authed } = await signInApi();
    expect((await authed.post("/api/auth/logout", { data: {}, headers: { origin: "https://evil.example" } })).status()).toBe(403);
    expect(await me(authed)).not.toBeNull(); // still signed in
    expect((await authed.get("/api/auth/logout")).status()).toBe(405);
  });

  test("logout deletes the server session: a copied cookie stops working", async () => {
    const { api } = await signInApi();
    const cookie = (await sessionCookie(api))!;
    expect((await post(api, "/api/auth/logout", {})).status()).toBe(200);
    expect(await me(api)).toBeNull();
    const replay = await newApi();
    await replay.storageState(); // fresh context, then replay the old token by header
    const r = await replay.get("/api/auth/me", { headers: { cookie: `karwan_session=${cookie.value}` } });
    expect((await r.json()).customer).toBeNull();
    expect((await replay.get("/api/account/orders", { headers: { cookie: `karwan_session=${cookie.value}` } })).status()).toBe(401);
  });
});

test.describe("accounts and orders", () => {
  test("/account lists only the signed-in customer's orders, newest first", async ({ page }) => {
    const a = await signInApi();
    const b = await signInApi();
    const a1 = await placeOrder(a.api);
    const a2 = await placeOrder(a.api);
    const b1 = await placeOrder(b.api);
    const guest = await placeOrder(await newApi());
    // an order carrying A's phone but placed by nobody must not show up either (phone on orders is unverified)
    const lookalike = await placeOrder(await newApi(), { phone: a.phone });

    expect((await (await a.api.get("/api/account/orders")).json()).orders.map((o: { code: string }) => o.code)).toEqual([a2.code, a1.code]);
    expect((await (await newApi()).get("/api/account/orders")).status()).toBe(401);

    await adoptSession(page, a.api);
    await page.goto("/account");
    const rows = page.getByTestId("my-order");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText(a2.code);
    await expect(rows.nth(1)).toContainText(a1.code);
    await expect(rows.nth(0)).toContainText("در انتظار پرداخت");
    await expect(rows.nth(0).getByRole("link", { name: /رهگیری/ })).toHaveAttribute("href", `/track?code=${a2.code}`);
    for (const other of [b1.code, guest.code, lookalike.code]) await expect(page.getByText(other)).toHaveCount(0);

    // /track: own order needs no e-mail; someone else's order is "not found" without the e-mail
    await page.goto(`/track?code=${a1.code}`);
    await hydrated(page.getByLabel("کد سفارش"));
    await expect(page.getByLabel("ایمیل ثبت‌شده در سفارش")).toHaveAttribute("placeholder", /اختیاری/);
    await page.getByRole("button", { name: "رهگیری" }).click();
    await expect(page.getByText("محتویات سفارش")).toBeVisible();
    await page.getByLabel("کد سفارش").fill(b1.code);
    await page.getByRole("button", { name: "رهگیری" }).click();
    await expect(page.getByText("سفارشی با این کد و ایمیل پیدا نشد.")).toBeVisible();
    // guests still need the e-mail on the API
    expect((await (await newApi()).get(`/api/orders?code=${a1.code}`)).status()).toBe(400);
    expect((await a.api.get(`/api/orders?code=${b1.code}`)).status()).toBe(404);
  });

  test("signed-in checkout is prefilled from profile + last order and the order is linked server-side", async ({ page }) => {
    const c = await signInApi();
    await placeOrder(c.api, {
      email: "regular@example.com",
      receiver: "مریم احمدی",
      address: "اصفهان، خیابان چهارباغ، پلاک ۱۲",
      city: "اصفهان",
      postalCode: "8134567890",
    });
    await adoptSession(page, c.api);
    await addToCartFromPdp(page, SSD);
    await page.goto("/checkout");
    await expect(page.getByTestId("checkout-prefilled")).toBeVisible();
    await expect(page.getByLabel("ایمیل")).toHaveValue("regular@example.com");
    await expect(page.getByLabel("نام و نام خانوادگی گیرنده")).toHaveValue("مریم احمدی");
    await expect(page.getByLabel("نشانی")).toHaveValue("اصفهان، خیابان چهارباغ، پلاک ۱۲");
    await expect(page.getByLabel("شهر")).toHaveValue("اصفهان");
    await expect(page.getByLabel("تلفن همراه")).toHaveValue(c.phone);

    await page.getByRole("button", { name: /بازبینی سفارش/ }).click();
    const toPay = page.getByRole("button", { name: /ادامه به پرداخت/ });
    await expect(toPay).toBeEnabled();
    await toPay.click();
    await page.getByRole("button", { name: /^پرداخت/ }).click();
    const code = (await page.getByText(/^KRW-[A-HJ-NP-Z2-9]{6}$/).innerText()).trim();
    const row = await testDb().order.findUniqueOrThrow({ where: { code }, include: { customer: true } });
    expect(row.customer?.phone).toBe(c.phone);

    await page.goto("/account");
    await expect(page.getByTestId("my-order").first()).toContainText(code);
    await expect(page.getByTestId("my-order")).toHaveCount(2);
  });

  test("guest checkout stays anonymous and a body customerId is ignored", async ({ page }) => {
    const victim = await signInApi();
    const victimId = (await testDb().customer.findUniqueOrThrow({ where: { phone: victim.phone } })).id;
    const api = await newApi();
    const { code } = await placeOrder(api, { customerId: victimId });
    expect((await testDb().order.findUniqueOrThrow({ where: { code } })).customerId).toBeNull();

    await page.goto("/");
    await expect(page.getByTestId("header-account")).toContainText("سلام، وارد شوید");
    await expect(page.getByTestId("header-account")).toHaveAttribute("href", "/login");
    await addToCartFromPdp(page, SSD);
    await page.goto("/checkout");
    await expect(page.getByTestId("checkout-prefilled")).toHaveCount(0);
    await expect(page.getByLabel("ایمیل")).toHaveValue("");
  });

  test("claim an order with code + e-mail; only unowned orders can be claimed; no auto-link by phone", async ({ page }) => {
    const c = await signInApi();
    const other = await signInApi();
    const guest = await newApi();
    const mine = await placeOrder(guest, { phone: c.phone });
    const taken = await placeOrder(other.api);
    const noClaimYet = await (await c.api.get("/api/account/orders")).json();
    expect(noClaimYet.orders).toHaveLength(0); // the phone on the order did not link it

    await adoptSession(page, c.api);
    await page.goto("/account");
    await hydrated(page.getByLabel("نام"));
    await page.getByLabel("کد سفارش برای افزودن").fill(mine.code);
    await page.getByLabel("ایمیل سفارش برای افزودن").fill("wrong@example.com");
    await page.getByRole("button", { name: "افزودن سفارش" }).click();
    await expect(page.getByText("سفارشی با این کد و ایمیل پیدا نشد.")).toBeVisible();

    await page.getByLabel("ایمیل سفارش برای افزودن").fill(mine.email.toUpperCase());
    await page.getByRole("button", { name: "افزودن سفارش" }).click();
    await expect(page.getByText("سفارش به حساب شما اضافه شد.")).toBeVisible();
    await expect(page.getByTestId("my-order")).toHaveCount(1);
    await expect(page.getByTestId("my-order")).toContainText(mine.code);

    // an order that already has an owner cannot be taken over (same answer as "not found")
    const steal = await post(c.api, "/api/account/claim", { code: taken.code, email: taken.email });
    expect(steal.status()).toBe(404);
    expect((await testDb().order.findUniqueOrThrow({ where: { code: taken.code } })).customerId).not.toBeNull();
    // claiming needs a session
    expect((await post(await newApi(), "/api/account/claim", { code: mine.code, email: mine.email })).status()).toBe(401);
  });

  test("profile form saves name and e-mail", async ({ page }) => {
    const c = await signInApi();
    await adoptSession(page, c.api);
    await page.goto("/account");
    const name = page.getByLabel("نام", { exact: true });
    await hydrated(name);
    await name.fill("سارا کریمی");
    await page.getByLabel("ایمیل حساب").fill("Sara@Example.com");
    await page.getByRole("button", { name: "ذخیره" }).click();
    await expect(page.getByText("اطلاعات ذخیره شد.")).toBeVisible();
    const row = await testDb().customer.findUniqueOrThrow({ where: { phone: c.phone } });
    expect(row.name).toBe("سارا کریمی");
    expect(row.email).toBe("sara@example.com");
    await page.goto("/");
    await expect(page.getByTestId("header-customer")).toHaveText("سارا کریمی");
  });
});
