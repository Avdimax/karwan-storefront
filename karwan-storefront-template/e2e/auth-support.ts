// Helpers for the customer sign-in specs: unique phones, reading codes from the fake SMS provider,
// API sign-in, direct DB access (tests only; the app has no test backdoors).
import { request as pwRequest, type APIRequestContext, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { resolveE2eDatabaseUrl } from "./db.mjs";
import { SMS_ORIGIN, SSD, expect, fakeIp, hydrated } from "./support";

const BASE = `http://localhost:${process.env.E2E_PORT ?? 3100}`;

let prisma: PrismaClient | undefined;
/** Prisma client on the e2e database only (resolveE2eDatabaseUrl refuses anything that is not *e2e*). */
export function testDb(): PrismaClient {
  prisma ??= new PrismaClient({ datasources: { db: { url: resolveE2eDatabaseUrl(process.cwd()) } } });
  return prisma;
}

export const ORIGIN_HEADERS = { origin: BASE } as const;

/** 09 + 9 random digits; never 09000000000 (the fake provider's failure number). */
export function uniquePhone(): string {
  return "09" + String(100_000_000 + Math.floor(Math.random() * 899_999_999));
}

interface SmsMessage {
  receptor: string;
  token: string;
  template: string;
  apiKey: string;
}

export async function smsMessages(api: APIRequestContext, phone: string): Promise<SmsMessage[]> {
  const r = await api.get(`${SMS_ORIGIN}/__test/messages`, { params: { receptor: phone } });
  return (await r.json()) as SmsMessage[];
}

/** Waits until `count` messages arrived for `phone` and returns the latest code. */
export async function latestCode(api: APIRequestContext, phone: string, count = 1): Promise<string> {
  await expect.poll(async () => (await smsMessages(api, phone)).length, { timeout: 10_000 }).toBeGreaterThanOrEqual(count);
  const all = await smsMessages(api, phone);
  return all[all.length - 1]!.token;
}

export async function newApi(): Promise<APIRequestContext> {
  return pwRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { "x-forwarded-for": fakeIp() } });
}

export const post = (api: APIRequestContext, url: string, data: unknown) => api.post(url, { data, headers: ORIGIN_HEADERS });

/** Full API sign-in; returns a context that carries the session cookie. */
export async function signInApi(phone = uniquePhone()) {
  const api = await newApi();
  const r = await post(api, "/api/auth/otp/request", { phone });
  expect(r.status()).toBe(200);
  const code = await latestCode(api, phone);
  const v = await post(api, "/api/auth/otp/verify", { phone, code });
  expect(v.status()).toBe(200);
  return { api, phone };
}

/** Hands an API context's cookies to a browser page. */
export async function adoptSession(page: Page, api: APIRequestContext) {
  await page.context().addCookies((await api.storageState()).cookies);
}

export async function sessionCookie(api: APIRequestContext) {
  return (await api.storageState()).cookies.find((c) => c.name === "karwan_session");
}

export async function placeOrder(
  api: APIRequestContext,
  over: Record<string, unknown> = {}
): Promise<{ code: string; email: string }> {
  const email = (over.email as string | undefined) ?? `buyer-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const r = await api.post("/api/orders", {
    data: {
      email,
      receiver: "گیرنده آزمایشی",
      address: "تهران، خیابان ولیعصر، پلاک ۱",
      city: "تهران",
      items: [{ store: SSD.store, externalId: SSD.externalId, qty: 1 }],
      ...over,
    },
  });
  expect(r.status()).toBe(200);
  return { code: (await r.json()).code as string, email };
}

/** UI sign-in through /login with Persian-digit input, returns once on the landing page. */
export async function signInUi(page: Page, api: APIRequestContext, phone: string, next?: string, typed: string = phone) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  const phoneInput = page.getByLabel("شماره موبایل");
  await hydrated(phoneInput);
  await phoneInput.fill(typed);
  const before = (await smsMessages(api, phone)).length;
  await page.getByRole("button", { name: "دریافت کد تأیید" }).click();
  const codeInput = page.getByLabel("کد تأیید");
  await expect(codeInput).toBeVisible();
  const code = await latestCode(api, phone, before + 1);
  await codeInput.fill(code);
  await page.getByRole("button", { name: "ورود", exact: true }).click();
}
