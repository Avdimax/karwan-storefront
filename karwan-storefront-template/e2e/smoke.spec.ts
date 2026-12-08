import { expect, test } from "./support";

const PAGES = ["/", "/stores", "/deals", "/collections"];

test.describe("smoke: pages render without uncaught errors", () => {
  for (const path of PAGES) {
    test(`GET ${path}`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("link", { name: "کاروان — صفحه اصلی" })).toBeVisible();
      await expect(page.getByRole("combobox", { name: "جست‌وجو در فروشگاه‌های جهانی" }).first()).toBeVisible();
      // let client components hydrate; the afterEach pageErrors fixture fails on any uncaught exception
      await page.waitForLoadState("networkidle");
    });
  }

  test("home renders seeded rails from the DB cache (no live fetch)", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "حافظه SSD از آمازون" })).toBeVisible();
  });

  test("/robots.txt", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("User-Agent: *");
    expect(body).toContain("Sitemap:");
    expect(body).toContain("Disallow: /checkout");
  });

  test("/sitemap.xml", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("<urlset");
    expect(body).toContain("/collections");
  });

  test("/api/health reports the database as up, uncached, without leaking config", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.json();
    expect(body).toMatchObject({ ok: true, db: "up" });
    expect(JSON.stringify(body)).not.toMatch(/postgres|password|secret/i);
    expect((await request.head("/api/health")).status()).toBe(200);
  });

  test("/manifest.webmanifest", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.status()).toBe(200);
    const m = await res.json();
    expect(typeof m.name).toBe("string");
    expect(m.name.length).toBeGreaterThan(0);
  });
});
