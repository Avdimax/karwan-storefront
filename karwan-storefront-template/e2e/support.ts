import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { landedCost } from "../src/lib/landed";
import fixtures from "./data/fixtures.json";

export const USD_IRR: number = fixtures.usdIrr;
export const [SSD, EARBUDS, MOUSE] = fixtures.products;
export const [VAPE, TV65, TV65_CLASS] = fixtures.blocked;

export const BUTTON_ADD = "افزودن به سبد خرید";

// 1x1 transparent PNG: stands in for every remote product image.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
);

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Server-side price math, restated from src/lib/quote.ts + landed.ts. */
export function expectedTotals(lines: Array<{ priceUsd: number; qty: number }>) {
  const subtotalUsd = r2(lines.reduce((s, l) => s + r2(l.priceUsd * l.qty), 0));
  const landedUsd = r2(lines.reduce((s, l) => s + r2(landedCost(l.priceUsd).total * l.qty), 0));
  const totalIrr = Math.round(landedUsd * USD_IRR);
  return { subtotalUsd, landedUsd, totalIrr, totalToman: Math.round(totalIrr / 10) };
}

/** "۳۴۲٬۳۴۰ تومان" -> 342340 (Persian/Arabic-Indic digits, any separators). */
export function parseDigits(text: string): number {
  const latin = text
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  return Number(latin.replace(/[^\d]/g, ""));
}

export const faDigits = (n: number) => n.toLocaleString("fa-IR");

/** Wait until React has hydrated the element (handlers attached), so early clicks/typing are not lost. */
export async function hydrated(locator: Locator) {
  await locator.waitFor({ state: "attached" });
  await locator.evaluate(
    (el) =>
      new Promise<void>((resolve, reject) => {
        const t0 = Date.now();
        const tick = () => {
          if (Object.keys(el).some((k) => k.startsWith("__reactProps"))) return resolve();
          if (Date.now() - t0 > 15_000) return reject(new Error("element never hydrated"));
          setTimeout(tick, 50);
        };
        tick();
      })
  );
}

export function pdpPath(p: { store: string; externalId: string }) {
  return `/product/${p.store}/${p.externalId}`;
}

export function headerCartLink(page: Page) {
  return page.locator("header").getByRole("link", { name: /^سبد خرید، \d+ کالا$/ });
}

export function buyBox(page: Page) {
  return page.getByRole("complementary", { name: "خرید" });
}

/** Open a PDP and add `qty` units (via the stepper) to the cart. */
export async function addToCartFromPdp(page: Page, p: { store: string; externalId: string }, qty = 1) {
  await page.goto(pdpPath(p));
  const add = buyBox(page).getByRole("button", { name: BUTTON_ADD });
  await expect(add).toBeEnabled();
  await hydrated(add);
  const label = (await headerCartLink(page).getAttribute("aria-label")) ?? "";
  const before = Number(label.match(/(\d+) کالا/)?.[1] ?? 0);
  for (let i = 1; i < qty; i++) await buyBox(page).getByRole("button", { name: "افزایش تعداد" }).click();
  await add.click();
  await expect(headerCartLink(page)).toHaveAttribute("aria-label", `سبد خرید، ${before + qty} کالا`);
}

/** Fresh IP per test (the server rate limiter keys on x-forwarded-for) */
export function fakeIp() {
  const r = () => 1 + Math.floor(Math.random() * 250);
  return `10.${r()}.${r()}.${r()}`;
}

type Fixtures = { pageErrors: Error[]; ip: string };

export const test = base.extend<Fixtures>({
  ip: async ({}, provide) => provide(fakeIp()),

  context: async ({ context, ip }, provide) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": ip });
    // Browser-side isolation: only the local server is reachable; remote images become a 1x1 PNG.
    await context.route(
      (url) => !["localhost", "127.0.0.1"].includes(url.hostname),
      (route) =>
        route.request().resourceType() === "image"
          ? route.fulfill({ status: 200, contentType: "image/png", body: PNG })
          : route.abort()
    );
    await provide(context);
  },

  // Collects uncaught page exceptions; every test fails if any occurred.
  pageErrors: [
    async ({ page }, provide) => {
      const errors: Error[] = [];
      page.on("pageerror", (e) => errors.push(e));
      await provide(errors);
      expect(errors, `uncaught page errors: ${errors.map((e) => e.message).join(" | ")}`).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Fake ZarinPal gateway started by e2e/serve.mjs (same default port). */
export const ZARINPAL_PORT = Number(process.env.E2E_ZARINPAL_PORT ?? 3199);
export const ZARINPAL_ORIGIN = `http://localhost:${ZARINPAL_PORT}`;

/** Fake SMS provider started by e2e/serve.mjs (same default port). */
export const SMS_PORT = Number(process.env.E2E_SMS_PORT ?? 3198);
export const SMS_ORIGIN = `http://localhost:${SMS_PORT}`;
