import { describe, expect, it } from "vitest";
import { hmac, resolveAuthSecret, safeEqual } from "../crypto";

describe("resolveAuthSecret", () => {
  it("uses a configured secret", () => expect(resolveAuthSecret("x".repeat(32), "production")).toBe("x".repeat(32)));
  it("throws in production when missing or short", () => {
    expect(() => resolveAuthSecret(undefined, "production")).toThrow(/AUTH_SECRET/);
    expect(() => resolveAuthSecret("short", "production")).toThrow(/AUTH_SECRET/);
  });
  it("falls back outside production", () => {
    expect(resolveAuthSecret(undefined, "development").length).toBeGreaterThan(16);
    expect(resolveAuthSecret(undefined, undefined).length).toBeGreaterThan(16);
  });
});

describe("hmac / safeEqual", () => {
  const s = "k".repeat(32);
  it("is deterministic and domain separated", () => {
    expect(hmac("otp", "a", s)).toBe(hmac("otp", "a", s));
    expect(hmac("otp", "a", s)).not.toBe(hmac("session", "a", s));
  });
  it("compares in constant time shape", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
