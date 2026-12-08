// src/lib/check-env.mjs (container entrypoint) mirrors the runtime validation. These tests pin the two
// together: whatever the script accepts must not make the app throw later, and vice versa.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkProductionEnv } from "../check-env.mjs";
import { resolveAuthSecret } from "../auth/crypto";
import { resolveSmsProvider } from "../sms";

const GOOD = {
  DATABASE_URL: "postgresql://u:p@db:5432/karwan?schema=public",
  AUTH_SECRET: "0123456789abcdef0123456789abcdef",
  SMS_PROVIDER: "kavenegar",
  KAVENEGAR_API_KEY: "k",
  KAVENEGAR_TEMPLATE: "karwan-otp",
  NEXT_PUBLIC_SITE_URL: "https://karwan.example",
  ZARINPAL_MERCHANT_ID: "11111111-1111-4111-8111-111111111111",
  ZARINPAL_MODE: "production",
  ADMIN_TOKEN: "t",
  ANTHROPIC_API_KEY: "a",
} as Record<string, string>;

const errs = (over: Record<string, string | undefined>) => {
  const e = { ...GOOD, ...over } as Record<string, string>;
  for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
  return checkProductionEnv(e).errors;
};

describe("checkProductionEnv", () => {
  it("accepts a complete production env with no warnings", () => {
    const r = checkProductionEnv(GOOD);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it("--db-only only needs DATABASE_URL", () => {
    expect(checkProductionEnv({ DATABASE_URL: GOOD.DATABASE_URL }, { dbOnly: true }).errors).toEqual([]);
    expect(checkProductionEnv({}, { dbOnly: true }).errors).toHaveLength(1);
    expect(checkProductionEnv({ DATABASE_URL: "file:./dev.db" }, { dbOnly: true }).errors).toHaveLength(1);
  });

  it("flags missing/short AUTH_SECRET exactly when the app would throw", () => {
    for (const v of [undefined, "", "short"]) {
      expect(() => resolveAuthSecret(v, "production")).toThrow();
      expect(errs({ AUTH_SECRET: v }).join()).toMatch(/AUTH_SECRET/);
    }
    expect(() => resolveAuthSecret(GOOD.AUTH_SECRET, "production")).not.toThrow();
  });

  const smsEnv = (o: Record<string, string | undefined>) => ({
    SMS_PROVIDER: undefined, SMS_BASE_URL: undefined, KAVENEGAR_API_KEY: undefined, KAVENEGAR_TEMPLATE: undefined,
    SMSIR_API_KEY: undefined, SMSIR_TEMPLATE_ID: undefined, SMSIR_CODE_PARAM: undefined, ...o,
  }) as Parameters<typeof resolveSmsProvider>[0];

  it("flags SMS misconfiguration exactly when resolveSmsProvider throws in production", () => {
    const cases: Record<string, string | undefined>[] = [
      { SMS_PROVIDER: undefined },
      { SMS_PROVIDER: "console" },
      { SMS_PROVIDER: "kavenegar", KAVENEGAR_API_KEY: undefined },
      { SMS_PROVIDER: "kavenegar", KAVENEGAR_TEMPLATE: undefined },
      { SMS_PROVIDER: "smsir", SMSIR_API_KEY: "k", SMSIR_TEMPLATE_ID: "abc" },
      { SMS_PROVIDER: "smsir", SMSIR_API_KEY: "k", SMSIR_TEMPLATE_ID: "0" },
      { SMS_PROVIDER: "smsir", SMSIR_API_KEY: undefined, SMSIR_TEMPLATE_ID: "123" },
      { SMS_PROVIDER: "smsir", SMSIR_API_KEY: "k", SMSIR_TEMPLATE_ID: "123" },
      { SMS_PROVIDER: "kavenegar" },
    ];
    for (const c of cases) {
      const merged = { ...GOOD, KAVENEGAR_API_KEY: undefined, KAVENEGAR_TEMPLATE: undefined, ...(c.SMS_PROVIDER === "kavenegar" ? { KAVENEGAR_API_KEY: "k", KAVENEGAR_TEMPLATE: "t" } : {}), ...c };
      let throws = false;
      try {
        resolveSmsProvider(smsEnv(merged), "production");
      } catch {
        throws = true;
      }
      const flagged = errs(merged).some((m) => /SMS_PROVIDER|KAVENEGAR|SMSIR/.test(m));
      expect({ c, flagged }).toEqual({ c, flagged: throws });
    }
  });

  it("flags invalid enum/number/url values", () => {
    expect(errs({ ZARINPAL_MODE: "live" }).join()).toMatch(/ZARINPAL_MODE/);
    expect(errs({ TRANSLATE_PROVIDER: "gpt" }).join()).toMatch(/TRANSLATE_PROVIDER/);
    expect(errs({ TRANSLATE_DAILY_BUDGET_CALLS: "-1" }).join()).toMatch(/TRANSLATE_DAILY_BUDGET_CALLS/);
    expect(errs({ TRANSLATE_DAILY_BUDGET_CALLS: "1.5" }).join()).toMatch(/TRANSLATE_DAILY_BUDGET_CALLS/);
    expect(errs({ NEXT_PUBLIC_SITE_URL: "not a url" }).join()).toMatch(/NEXT_PUBLIC_SITE_URL/);
    expect(errs({ ZARINPAL_BASE_URL: "nope" }).join()).toMatch(/ZARINPAL_BASE_URL/);
  });

  it("only warns (does not fail) for optional features", () => {
    const e = { ...GOOD } as Record<string, string | undefined>;
    delete e.ZARINPAL_MERCHANT_ID;
    delete e.ADMIN_TOKEN;
    delete e.ANTHROPIC_API_KEY;
    delete e.NEXT_PUBLIC_SITE_URL;
    const r = checkProductionEnv(e as Record<string, string>);
    expect(r.errors).toEqual([]);
    expect(r.warnings.length).toBeGreaterThanOrEqual(4);
  });
});

// The same invalid values must also be rejected by src/env.ts (the runtime source of truth).
describe("parity with src/env.ts", () => {
  const saved = { ...process.env };
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    process.env = { ...saved };
    vi.restoreAllMocks();
  });

  const cases: [string, string][] = [
    ["ZARINPAL_MODE", "live"],
    ["TRANSLATE_PROVIDER", "gpt"],
    ["TRANSLATE_DAILY_BUDGET_CALLS", "-1"],
    ["NEXT_PUBLIC_SITE_URL", "not a url"],
    ["ZARINPAL_BASE_URL", "nope"],
    ["DATABASE_URL", "file:./dev.db"],
  ];
  for (const [k, v] of cases) {
    it(`${k}=${v} is rejected by both`, async () => {
      process.env = { ...saved, ...GOOD, [k]: v } as NodeJS.ProcessEnv;
      const { requireEnv } = await import("@/env");
      expect(() => requireEnv(k as never)).toThrow();
      expect(errs({ [k]: v }).join()).toMatch(new RegExp(k));
    });
  }
});
