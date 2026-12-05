import { describe, expect, it } from "vitest";
import {
  FLOW_STATUSES,
  ORDER_STATUSES,
  STATUS_DESC_FA,
  STATUS_LABEL_FA,
  canTransition,
  hasShippedInternationally,
  nextStatuses,
  storedValuesFor,
  normalizeStatus,
  statusLabelFa,
} from "../lifecycle";

describe("order lifecycle", () => {
  it("allows the forward happy path one step at a time", () => {
    for (let i = 0; i < FLOW_STATUSES.length - 1; i++) {
      expect(canTransition(FLOW_STATUSES[i]!, FLOW_STATUSES[i + 1]!)).toBe(true);
    }
  });

  it("does not allow skipping or going backwards", () => {
    expect(canTransition("PAID", "SHIPPED_INTL")).toBe(false);
    expect(canTransition("PURCHASED", "PAID")).toBe(false);
    expect(canTransition("DELIVERED", "OUT_FOR_DELIVERY")).toBe(false);
    expect(canTransition("PAID", "PAID")).toBe(false);
  });

  it("allows cancel only before international shipping", () => {
    expect(canTransition("PENDING_PAYMENT", "CANCELLED")).toBe(true);
    expect(canTransition("PAID", "CANCELLED")).toBe(true);
    expect(canTransition("PURCHASED", "CANCELLED")).toBe(true);
    for (const s of ["SHIPPED_INTL", "IN_CUSTOMS", "OUT_FOR_DELIVERY", "DELIVERED"] as const) {
      expect(canTransition(s, "CANCELLED")).toBe(false);
    }
  });

  it("allows refund only after payment", () => {
    expect(canTransition("PENDING_PAYMENT", "REFUNDED")).toBe(false);
    for (const s of ["PAID", "PURCHASED", "SHIPPED_INTL", "IN_CUSTOMS", "OUT_FOR_DELIVERY", "DELIVERED"] as const) {
      expect(canTransition(s, "REFUNDED")).toBe(true);
    }
  });

  it("treats CANCELLED and REFUNDED as terminal", () => {
    expect(nextStatuses("CANCELLED")).toEqual([]);
    expect(nextStatuses("REFUNDED")).toEqual([]);
  });

  it("maps legacy values", () => {
    expect(normalizeStatus("PROCESSING")).toBe("PAID");
    expect(normalizeStatus("SHIPPED")).toBe("SHIPPED_INTL");
    expect(canTransition("PROCESSING", "PURCHASED")).toBe(true);
    expect(canTransition("SHIPPED", "IN_CUSTOMS")).toBe(true);
    expect(statusLabelFa("SHIPPED")).toBe(STATUS_LABEL_FA.SHIPPED_INTL);
  });

  it("rejects unknown statuses", () => {
    expect(canTransition("BOGUS", "PAID")).toBe(false);
    expect(canTransition("PAID", "BOGUS")).toBe(false);
    expect(canTransition("PAID", "SHIPPED")).toBe(false); // target must be canonical
    expect(nextStatuses("BOGUS")).toEqual([]);
    expect(normalizeStatus("BOGUS")).toBeNull();
  });

  it("has Persian label and description for every status", () => {
    for (const s of ORDER_STATUSES) {
      expect(STATUS_LABEL_FA[s]).toMatch(/[؀-ۿ]/);
      expect(STATUS_DESC_FA[s]).toMatch(/[؀-ۿ]/);
    }
  });

  it("knows when tracking info may be shown", () => {
    expect(hasShippedInternationally("PURCHASED")).toBe(false);
    expect(hasShippedInternationally("SHIPPED")).toBe(true);
    expect(hasShippedInternationally("DELIVERED")).toBe(true);
    expect(hasShippedInternationally("REFUNDED")).toBe(false);
  });

  it("lists stored aliases for filtering", () => {
    expect(storedValuesFor("PAID")).toEqual(["PAID", "PROCESSING"]);
    expect(storedValuesFor("SHIPPED_INTL")).toEqual(["SHIPPED_INTL", "SHIPPED"]);
    expect(storedValuesFor("DELIVERED")).toEqual(["DELIVERED"]);
  });
});
