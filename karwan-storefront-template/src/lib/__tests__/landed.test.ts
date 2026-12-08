import { describe, it, expect } from "vitest";
import { landedCost, landedTotal } from "@/lib/landed";

describe("landedCost", () => {
  it("applies the minimums on tiny items", () => {
    const b = landedCost(10);
    expect(b.shipping).toBe(5); // 8% = 0.8 < 5
    expect(b.service).toBe(2); // 7% = 0.7 < 2
    expect(b.customs).toBe(2.25); // 15% of 15
    expect(b.total).toBe(19.25);
  });

  it("uses percentage rates above the minimums", () => {
    const b = landedCost(100);
    expect(b.shipping).toBe(8);
    expect(b.service).toBe(7);
    expect(b.customs).toBe(16.2);
    expect(b.total).toBe(131.2);
  });

  it("switches shipping from min to rate above 62.5", () => {
    expect(landedCost(62.5).shipping).toBe(5);
    expect(landedCost(75).shipping).toBe(6);
    expect(landedCost(100).shipping).toBeGreaterThan(5);
  });

  it("components sum to total (within a cent)", () => {
    for (const p of [0.99, 7.77, 19.99, 49.5, 123.45, 999.99, 2500]) {
      const b = landedCost(p);
      expect(Math.abs(b.item + b.shipping + b.customs + b.service - b.total)).toBeLessThanOrEqual(0.02);
    }
  });

  it("rounds every field to 2 decimals", () => {
    const b = landedCost(33.333);
    for (const v of Object.values(b)) {
      expect(Math.round(v * 100) / 100).toBe(v);
    }
  });

  it("is monotonic in item price", () => {
    let prev = 0;
    for (let p = 1; p <= 500; p += 7) {
      const t = landedCost(p).total;
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
  });

  it("zero item still charges the minimums", () => {
    const b = landedCost(0);
    expect(b.item).toBe(0);
    expect(b.shipping).toBe(5);
    expect(b.service).toBe(2);
    expect(b.customs).toBe(0.75);
    expect(b.total).toBe(7.75);
  });

  it("negative input is not clamped (current behaviour)", () => {
    const b = landedCost(-10);
    expect(b.item).toBe(-10);
    expect(b.shipping).toBe(5);
    expect(b.service).toBe(2);
  });
});

describe("landedTotal", () => {
  it("returns null for null", () => {
    expect(landedTotal(null)).toBeNull();
  });
  it("returns null for NaN and Infinity", () => {
    expect(landedTotal(NaN)).toBeNull();
    expect(landedTotal(Infinity)).toBeNull();
    expect(landedTotal(-Infinity)).toBeNull();
  });
  it("matches landedCost().total", () => {
    expect(landedTotal(100)).toBe(131.2);
    expect(landedTotal(10)).toBe(landedCost(10).total);
  });
  it("0 is a number, not null", () => {
    expect(landedTotal(0)).toBe(7.75);
  });
});
