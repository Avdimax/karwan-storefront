import { BUTTON_ADD, SSD, TV65, TV65_CLASS, VAPE, expect, hydrated, pdpPath, test } from "./support";

test.describe("catalog guardrail", () => {
  for (const [name, item] of [
    ["vape product", VAPE],
    ["65-inch TV", TV65],
  ] as const) {
    test(`${name}: PDP shows the policy page with no add-to-cart`, async ({ page }) => {
      await page.goto(pdpPath(item));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("button", { name: BUTTON_ADD })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "بازگشت به فروشگاه" })).toBeVisible();
    });

    test(`${name}: /api/quote marks it BLOCKED and the whole quote not orderable`, async ({ request, ip }) => {
      const res = await request.post("/api/quote", {
        headers: { "x-forwarded-for": ip },
        data: {
          lines: [
            { store: SSD.store, externalId: SSD.externalId, qty: 1 },
            { store: item.store, externalId: item.externalId, qty: 1 },
          ],
        },
      });
      const q = await res.json();
      expect(q.ok).toBe(false);
      const bad = q.lines.find((l: { externalId: string }) => l.externalId === item.externalId);
      expect(bad.ok).toBe(false);
      expect(bad.issue).toBe("BLOCKED");
      expect(q.lines.find((l: { externalId: string }) => l.externalId === SSD.externalId).ok).toBe(true);
    });

    test(`${name}: /api/orders refuses to create an order (422)`, async ({ request, ip }) => {
      const res = await request.post("/api/orders", {
        headers: { "x-forwarded-for": ip },
        data: {
          email: "blocked@example.com",
          receiver: "Blocked Tester",
          address: "Somewhere 123, Tehran",
          city: "تهران",
          items: [{ store: item.store, externalId: item.externalId, qty: 1 }],
        },
      });
      expect(res.status()).toBe(422);
      expect((await res.json()).code).toBe("BLOCKED");
    });
  }

  // Regression: hyphenated size and "Class" between size and TV must still be caught.
  test("65-inch 'Class' TV title is blocked", async ({ request, ip }) => {
    const res = await request.post("/api/quote", {
      headers: { "x-forwarded-for": ip },
      data: { lines: [{ store: TV65_CLASS.store, externalId: TV65_CLASS.externalId, qty: 1 }] },
    });
    expect((await res.json()).lines[0].issue).toBe("BLOCKED");
  });

  test("a blocked item already in a stale cart cannot proceed to checkout", async ({ page }) => {
    await page.goto("/robots.txt");
    await page.evaluate((item) => {
      localStorage.setItem(
        "karwan-cart",
        JSON.stringify({
          state: {
            items: [
              {
                store: item.store,
                externalId: item.externalId,
                title: item.title,
                titleFa: null,
                image: item.image,
                url: item.url,
                priceUsd: item.priceUsd,
                qty: 1,
              },
            ],
          },
          version: 0,
        })
      );
    }, VAPE);
    await page.goto("/cart");
    await expect(page.getByText("برخی کالاها قابل سفارش نیستند؛ لطفاً آن‌ها را از سبد حذف کنید.")).toBeVisible();
    // the CTA is a disabled span, not a link to /checkout
    await expect(page.getByRole("link", { name: /ادامه و ثبت سفارش/ })).toHaveCount(0);
    await expect(page.getByText("ادامه و ثبت سفارش")).toBeVisible();

    const remove = page.getByRole("button", { name: "حذف از سبد" });
    await hydrated(remove);
    await remove.click();
    await expect(page.getByText("سبد خرید شما خالی است")).toBeVisible();
  });
});
