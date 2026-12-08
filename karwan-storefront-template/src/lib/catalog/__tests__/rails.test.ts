import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/catalog/adapters/amazon", () => ({ amazonAdapter: { id: "amazon", search: vi.fn() } }));
vi.mock("@/lib/catalog/adapters/ebay", () => ({ ebayAdapter: { id: "ebay", search: vi.fn() } }));
vi.mock("@/lib/catalog/adapters/aliexpress", () => ({ aliexpressAdapter: { id: "aliexpress", search: vi.fn() } }));
vi.mock("@/lib/catalog/translate", () => ({ translateTitles: vi.fn() }));

import { dropTeaserPrices, isPresentable } from "@/lib/catalog/rails";
import type { RawOffer } from "@/lib/catalog/types";

const offer = (over: Partial<RawOffer> = {}): RawOffer => ({
  store: "amazon",
  externalId: "B0TEST0001",
  title: "Anker 65W USB-C Charger",
  url: "https://www.amazon.com/dp/B0TEST0001",
  image: "https://m.media-amazon.com/images/I/x.jpg",
  priceUsd: 29.99,
  rating: 4.5,
  reviews: 100,
  ...over,
});

const prices = (ps: number[]) => ps.map((priceUsd) => ({ priceUsd }));

describe("dropTeaserPrices", () => {
  it("leaves fewer than 4 items untouched, even absurd ones", () => {
    const items = prices([0.5, 100, 120]);
    expect(dropTeaserPrices(items)).toBe(items);
  });

  it("drops prices below 30% of the median", () => {
    // sorted [1.09, 20, 25, 30, 40] -> median 25 -> floor max(3, 7.5) = 7.5
    const out = dropTeaserPrices(prices([20, 1.09, 30, 25, 40]));
    expect(out.map((i) => i.priceUsd)).toEqual([20, 30, 25, 40]);
  });

  it("uses the $3 absolute floor when 30% of median is lower", () => {
    // median 5 -> 30% = 1.5 -> floor 3
    const out = dropTeaserPrices(prices([2, 5, 5, 6, 7]));
    expect(out.map((i) => i.priceUsd)).toEqual([5, 5, 6, 7]);
  });

  it("keeps the boundary price exactly at the threshold", () => {
    // sorted [3,10,10,10] median(idx2)=10 -> floor max(3,3)=3 -> 3 kept
    const out = dropTeaserPrices(prices([3, 10, 10, 10]));
    expect(out).toHaveLength(4);
  });

  it("keeps everything when prices are tightly clustered", () => {
    expect(dropTeaserPrices(prices([20, 21, 22, 23, 24]))).toHaveLength(5);
  });

  it("preserves original order and extra fields", () => {
    const items = [
      { priceUsd: 40, id: "a" },
      { priceUsd: 0.99, id: "b" },
      { priceUsd: 30, id: "c" },
      { priceUsd: 35, id: "d" },
    ];
    expect(dropTeaserPrices(items).map((i) => i.id)).toEqual(["a", "c", "d"]);
  });

  it("does not mutate the input", () => {
    const items = prices([40, 1, 30, 35, 32]);
    const copy = [...items];
    dropTeaserPrices(items);
    expect(items).toEqual(copy);
  });

  it("empty input", () => {
    expect(dropTeaserPrices([])).toEqual([]);
  });
});

describe("isPresentable", () => {
  it("accepts a good offer", () => {
    expect(isPresentable(offer())).toBe(true);
  });

  it.each([
    ["null price", { priceUsd: null }],
    ["zero price", { priceUsd: 0 }],
    ["negative price", { priceUsd: -5 }],
    ["NaN price", { priceUsd: NaN }],
    ["Infinity price", { priceUsd: Infinity }],
    ["http image", { image: "http://cdn.example.com/x.jpg" }],
    ["empty image", { image: "" }],
    ["protocol-relative image", { image: "//cdn.example.com/x.jpg" }],
    ["KRW- curated id", { externalId: "KRW-001" }],
    ["empty id", { externalId: "" }],
    ["http product url", { url: "http://www.amazon.com/dp/B0TEST0001" }],
  ] as [string, Partial<RawOffer>][])("rejects %s", (_name, over) => {
    expect(isPresentable(offer(over))).toBe(false);
  });

  it("rejects offers blocked by the guardrail", () => {
    expect(isPresentable(offer({ title: "DJI Mini 4 Pro Drone" }))).toBe(false);
    expect(isPresentable(offer({ title: "Sofa 3 seater" }))).toBe(false);
  });

  it("accepts guardrail notices (not blocked)", () => {
    expect(isPresentable(offer({ title: "Apple iPhone 15 Pro 256GB", priceUsd: 999 }))).toBe(true);
  });

  it("an id merely containing KRW- later is fine", () => {
    expect(isPresentable(offer({ externalId: "AKRW-1" }))).toBe(true);
  });
});
