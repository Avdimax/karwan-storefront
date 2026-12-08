import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { rateLimit, clientIp, __resetRateLimits } from "@/lib/rate-limit";

const req = (ip?: string, header: "x-forwarded-for" | "x-real-ip" = "x-forwarded-for") =>
  new Request("http://localhost/api/x", { headers: ip ? { [header]: ip } : {} });

const opts = { bucket: "search", limit: 3, windowMs: 10_000 };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  __resetRateLimits();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("rateLimit", () => {
  it("allows up to the limit then returns 429", async () => {
    for (let i = 0; i < 3; i++) expect(rateLimit(req("1.1.1.1"), opts)).toBeNull();
    const res = rateLimit(req("1.1.1.1"), opts);
    expect(res).not.toBeNull();
    expect(res!.status).toBe(429);
    const body = await res!.json();
    expect(typeof body.error).toBe("string");
  });

  it("keeps blocking within the window", () => {
    for (let i = 0; i < 3; i++) rateLimit(req("1.1.1.1"), opts);
    expect(rateLimit(req("1.1.1.1"), opts)?.status).toBe(429);
    expect(rateLimit(req("1.1.1.1"), opts)?.status).toBe(429);
  });

  it("sets Retry-After in whole seconds, at least 1", () => {
    for (let i = 0; i < 3; i++) rateLimit(req("1.1.1.1"), opts);
    expect(rateLimit(req("1.1.1.1"), opts)!.headers.get("Retry-After")).toBe("10");
    vi.advanceTimersByTime(4_500);
    expect(rateLimit(req("1.1.1.1"), opts)!.headers.get("Retry-After")).toBe("6");
    vi.advanceTimersByTime(5_499);
    expect(rateLimit(req("1.1.1.1"), opts)!.headers.get("Retry-After")).toBe("1");
  });

  it("different IPs have independent counters", () => {
    for (let i = 0; i < 3; i++) rateLimit(req("1.1.1.1"), opts);
    expect(rateLimit(req("1.1.1.1"), opts)?.status).toBe(429);
    expect(rateLimit(req("2.2.2.2"), opts)).toBeNull();
  });

  it("different buckets have independent counters", () => {
    for (let i = 0; i < 3; i++) rateLimit(req("1.1.1.1"), opts);
    expect(rateLimit(req("1.1.1.1"), opts)?.status).toBe(429);
    expect(rateLimit(req("1.1.1.1"), { ...opts, bucket: "orders" })).toBeNull();
  });

  it("resets after the window elapses", () => {
    for (let i = 0; i < 4; i++) rateLimit(req("1.1.1.1"), opts);
    expect(rateLimit(req("1.1.1.1"), opts)?.status).toBe(429);
    vi.advanceTimersByTime(10_000);
    expect(rateLimit(req("1.1.1.1"), opts)).toBeNull();
    // new window starts fresh: 2 more allowed, 4th total in window blocked
    expect(rateLimit(req("1.1.1.1"), opts)).toBeNull();
    expect(rateLimit(req("1.1.1.1"), opts)).toBeNull();
    expect(rateLimit(req("1.1.1.1"), opts)?.status).toBe(429);
  });

  it("__resetRateLimits clears state", () => {
    for (let i = 0; i < 4; i++) rateLimit(req("1.1.1.1"), opts);
    __resetRateLimits();
    expect(rateLimit(req("1.1.1.1"), opts)).toBeNull();
  });

  it("limit of 1 blocks the second request", () => {
    const o = { ...opts, limit: 1 };
    expect(rateLimit(req("9.9.9.9"), o)).toBeNull();
    expect(rateLimit(req("9.9.9.9"), o)?.status).toBe(429);
  });

  it("sweeps expired entries after a minute without breaking limits", () => {
    rateLimit(req("1.1.1.1"), opts);
    vi.advanceTimersByTime(61_000);
    expect(rateLimit(req("2.2.2.2"), opts)).toBeNull();
    expect(rateLimit(req("1.1.1.1"), opts)).toBeNull();
  });
});

describe("clientIp", () => {
  it("uses the first x-forwarded-for entry", () => {
    expect(clientIp(req("3.3.3.3, 4.4.4.4"))).toBe("3.3.3.3");
  });
  it("falls back to x-real-ip then 'local'", () => {
    expect(clientIp(req("5.5.5.5", "x-real-ip"))).toBe("5.5.5.5");
    expect(clientIp(req())).toBe("local");
  });
  it("requests without a header share the 'local' bucket", () => {
    for (let i = 0; i < 3; i++) rateLimit(req(), opts);
    expect(rateLimit(req(), opts)?.status).toBe(429);
  });
});
