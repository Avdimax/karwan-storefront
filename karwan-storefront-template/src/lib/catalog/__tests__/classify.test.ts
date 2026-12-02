import { describe, it, expect, vi } from "vitest";

// engine.ts pulls in the Prisma client and store adapters at import time.
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/pdp", () => ({ upsertProductCache: vi.fn() }));

import { classifyQuery } from "@/lib/catalog/engine";

describe("classifyQuery — price cap", () => {
  it.each([
    ["wireless headphones under 50", 50],
    ["headphones below $30", 30],
    ["headphones max 25", 25],
    ["iphone <100", 100],
    ["هدفون بی‌سیم زیر ۵۰ دلار", 50],
    ["هدفون زیر 20", 20],
  ])("%s -> $%s", (q, cap) => {
    expect(classifyQuery(q).priceCapUsd).toBe(cap);
  });

  it("treats numbers >= 1000 as Toman and converts to USD", () => {
    const c = classifyQuery("لپ تاپ زیر ۲۰,۰۰۰,۰۰۰ تومان");
    expect(c.priceCapUsd).toBeCloseTo(68.36, 2);
  });

  it("no price phrase -> no cap", () => {
    expect(classifyQuery("sony xm5").priceCapUsd).toBeUndefined();
  });

  it("zero is not a valid cap", () => {
    expect(classifyQuery("headphones under 0").priceCapUsd).toBeUndefined();
  });
});

describe("classifyQuery — language, brands, category", () => {
  it("detects Persian and normalizes through the lexicon", () => {
    const c = classifyQuery("هدفون بی‌سیم زیر ۵۰ دلار");
    expect(c.language).toBe("fa");
    expect(c.type).toBe("KEYWORD");
    expect(c.normalized).toBe("headphones wireless");
    expect(c.keywords).toEqual(["headphones", "wireless"]);
    expect(c.category).toBe("Audio");
  });

  it("detects English and lowercases", () => {
    const c = classifyQuery("Sony WH-1000XM5");
    expect(c.language).toBe("en");
    expect(c.normalized).toBe("sony wh-1000xm5");
    expect(c.brands).toEqual(["sony"]);
  });

  it("detects multiple brands", () => {
    expect(classifyQuery("apple airpods").brands).toEqual(expect.arrayContaining(["apple", "airpods"]));
  });

  it("detects brands in Persian queries via transliteration", () => {
    expect(classifyQuery("گوشی سامسونگ").brands).toContain("samsung");
  });

  it("no brand -> empty list", () => {
    expect(classifyQuery("usb cable").brands).toEqual([]);
  });

  it("«دلار» does not produce a dell brand", () => {
    expect(classifyQuery("هدفون زیر ۵۰ دلار").brands).not.toContain("dell");
    expect(classifyQuery("مدل هدفون").brands).not.toContain("dell");
  });

  it("category detection", () => {
    expect(classifyQuery("gaming laptop").category).toBe("Computers");
    expect(classifyQuery("nike sneakers").category).toBe("Fashion");
    expect(classifyQuery("zzzz").category).toBeUndefined();
  });
});

describe("classifyQuery — input handling and URLs", () => {
  it("trims and collapses nothing but edges; empty stays empty", () => {
    const c = classifyQuery("   ");
    expect(c.raw).toBe("");
    expect(c.normalized).toBe("");
    expect(c.keywords).toEqual([]);
  });

  it("splits keywords on whitespace", () => {
    expect(classifyQuery("ssd   1tb").keywords).toEqual(["ssd", "1tb"]);
  });

  it("Amazon search URL -> keyword param", () => {
    const c = classifyQuery("https://www.amazon.com/s?k=Nike+Shoes");
    expect(c.type).toBe("URL");
    expect(c.urlStore).toBe("amazon");
    expect(c.normalized).toBe("nike shoes");
  });

  it("Amazon product URL -> ASIN", () => {
    const c = classifyQuery("https://www.amazon.com/dp/B08N5WRWNW");
    expect(c.urlStore).toBe("amazon");
    expect(c.normalized).toBe("b08n5wrwnw");
  });

  it("eBay URL -> _nkw", () => {
    const c = classifyQuery("https://www.ebay.com/sch/i.html?_nkw=ps5");
    expect(c.urlStore).toBe("ebay");
    expect(c.normalized).toBe("ps5");
  });
});
