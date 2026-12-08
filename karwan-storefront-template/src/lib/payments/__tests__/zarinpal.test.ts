import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  auditRequestBody,
  requestPayment,
  startPayUrl,
  verifyPayment,
  zarinpalMessageFa,
  type ZarinpalConfig,
} from "@/lib/payments/zarinpal";
import { orderAmountIrr } from "@/lib/payments/service";

const MERCHANT = "12345678-1234-4234-8234-123456789012";
const config: ZarinpalConfig = { merchantId: MERCHANT, baseUrl: "https://sandbox.zarinpal.com", mode: "sandbox" };
const AUTH = "S000000000000000000000000000abcdefgh";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const sent = () => {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return { url, init, body: JSON.parse(String(init.body)) as Record<string, unknown> };
};

describe("requestPayment", () => {
  const input = { amountIrr: 3_423_400, callbackUrl: "https://karwan.example/payments/callback", description: "سفارش کاروان KRW-AAAAAA", config };

  it("posts the documented v4 body and returns the authority on code 100", async () => {
    fetchMock.mockResolvedValue(json({ data: { code: 100, message: "Success", authority: AUTH, fee_type: "Merchant", fee: 1200 }, errors: [] }));
    const r = await requestPayment({ ...input, metadata: { email: "a@b.com", order_id: "KRW-AAAAAA" } });
    expect(r).toMatchObject({ ok: true, authority: AUTH, fee: 1200 });
    const { url, init, body } = sent();
    expect(url).toBe("https://sandbox.zarinpal.com/pg/v4/payment/request.json");
    expect(init.method).toBe("POST");
    expect(body).toMatchObject({
      merchant_id: MERCHANT,
      amount: 3_423_400,
      currency: "IRR",
      callback_url: input.callbackUrl,
      description: input.description,
      metadata: { email: "a@b.com", order_id: "KRW-AAAAAA" },
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("maps documented error codes to Persian messages (errors object, data = [])", async () => {
    fetchMock.mockResolvedValue(json({ data: [], errors: { code: -9, message: "Validation error", validations: [] } }, 422));
    const r = await requestPayment(input);
    expect(r).toMatchObject({ ok: false, code: -9, unreachable: false });
    expect(r.ok === false && r.messageFa).toBe(zarinpalMessageFa(-9));
    expect(zarinpalMessageFa(-41)).toContain("۱۰۰ میلیون");
  });

  it("treats network errors and non-JSON bodies as unreachable", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect(await requestPayment(input)).toMatchObject({ ok: false, unreachable: true });
    fetchMock.mockResolvedValueOnce(new Response("<html>502</html>", { status: 502 }));
    expect(await requestPayment(input)).toMatchObject({ ok: false, unreachable: true });
  });

  it("rejects a 100 without authority and unknown shapes", async () => {
    fetchMock.mockResolvedValueOnce(json({ data: { code: 100 }, errors: [] }));
    expect((await requestPayment(input)).ok).toBe(false);
    fetchMock.mockResolvedValueOnce(json({ hello: "world" }));
    expect((await requestPayment(input)).ok).toBe(false);
    fetchMock.mockResolvedValueOnce(json("nope"));
    expect((await requestPayment(input)).ok).toBe(false);
  });

  it("refuses non-positive or fractional amounts without calling the gateway", async () => {
    for (const amountIrr of [0, -5, 10.5, NaN]) expect((await requestPayment({ ...input, amountIrr })).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never logs the merchant id and the audit body omits it", async () => {
    const spies = (["log", "warn", "error", "info"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    fetchMock.mockRejectedValue(new Error("boom"));
    await requestPayment(input);
    for (const s of spies) expect(JSON.stringify(s.mock.calls)).not.toContain(MERCHANT);
    expect(JSON.stringify(auditRequestBody(input))).not.toContain(MERCHANT);
  });
});

describe("verifyPayment", () => {
  const input = { amountIrr: 3_423_400, authority: AUTH, config };

  it("returns ref id, masked pan and fee on 100", async () => {
    fetchMock.mockResolvedValue(
      json({ data: { code: 100, message: "Verified", ref_id: 201, card_pan: "502229******5995", card_hash: "abc", fee_type: "Merchant", fee: 1000 }, errors: [] })
    );
    const r = await verifyPayment(input);
    expect(r).toMatchObject({ ok: true, alreadyVerified: false, refId: "201", cardPan: "502229******5995", fee: 1000 });
    const { url, body } = sent();
    expect(url).toBe("https://sandbox.zarinpal.com/pg/v4/payment/verify.json");
    expect(body).toEqual({ merchant_id: MERCHANT, amount: 3_423_400, authority: AUTH });
  });

  it("treats 101 as success (already verified)", async () => {
    fetchMock.mockResolvedValue(json({ data: { code: 101, message: "Verified", ref_id: 201, card_pan: "502229******5995" }, errors: [] }));
    expect(await verifyPayment(input)).toMatchObject({ ok: true, alreadyVerified: true, refId: "201" });
  });

  it.each([-50, -51, -53, -54, -55])("rejects documented failure code %i", async (code) => {
    fetchMock.mockResolvedValue(json({ data: [], errors: { code, message: "x", validations: [] } }, 400));
    const r = await verifyPayment(input);
    expect(r).toMatchObject({ ok: false, unreachable: false, code });
    expect(r.ok === false && r.messageFa).toBe(zarinpalMessageFa(code));
  });

  it("is a single attempt: a failure is never retried", async () => {
    fetchMock.mockRejectedValue(new Error("timeout"));
    expect(await verifyPayment(input)).toMatchObject({ ok: false, unreachable: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("garbage 200 responses are 'unreachable' (undecided), not 'verified'", async () => {
    fetchMock.mockResolvedValue(json({ data: { code: "weird" }, errors: [] }));
    expect(await verifyPayment(input)).toMatchObject({ ok: false, unreachable: true });
    fetchMock.mockResolvedValue(json({ data: {}, errors: [] }));
    expect((await verifyPayment(input)).ok).toBe(false);
  });
});

describe("helpers", () => {
  it("builds the StartPay URL for the configured host", () => {
    expect(startPayUrl(config, AUTH)).toBe(`https://sandbox.zarinpal.com/pg/StartPay/${AUTH}`);
  });
  it("orderAmountIrr rounds and enforces the gateway maximum", () => {
    expect(orderAmountIrr(1234.4)).toBe(1234);
    expect(orderAmountIrr(0)).toBeNull();
    expect(orderAmountIrr(-1)).toBeNull();
    expect(orderAmountIrr(1_000_000_000)).toBe(1_000_000_000);
    expect(orderAmountIrr(1_000_000_001)).toBeNull();
    expect(orderAmountIrr(NaN)).toBeNull();
  });
});

describe("gateway answers with an empty data object and a top-level error", () => {
  it("verify: reads the code from errors (HTTP 401 body seen on the sandbox)", async () => {
    fetchMock.mockResolvedValue(
      json({ data: {}, errors: { message: "Session is not valid, session is not active paid try.", code: -51, validations: [] } }, 401)
    );
    expect(await verifyPayment({ amountIrr: 100_000, authority: AUTH, config })).toMatchObject({ ok: false, unreachable: false, code: -51 });
  });
});

describe("getZarinpalConfig", () => {
  const load = async (vars: Record<string, string>) => {
    vi.resetModules();
    for (const k of ["ZARINPAL_MERCHANT_ID", "ZARINPAL_MODE", "ZARINPAL_BASE_URL"]) vi.stubEnv(k, "");
    for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v);
    vi.stubEnv("DATABASE_URL", "postgresql://u@localhost:5432/x");
    return import("@/lib/payments/zarinpal");
  };
  afterEach(() => vi.unstubAllEnvs());

  it("is null (payments disabled, never a throw) without a merchant id or with a malformed one", async () => {
    expect((await load({})).getZarinpalConfig()).toBeNull();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await load({ ZARINPAL_MERCHANT_ID: "short" })).getZarinpalConfig()).toBeNull();
  });
  it("defaults to the sandbox host; production and override are honoured", async () => {
    expect((await load({ ZARINPAL_MERCHANT_ID: MERCHANT })).getZarinpalConfig()).toMatchObject({ baseUrl: "https://sandbox.zarinpal.com", mode: "sandbox" });
    expect((await load({ ZARINPAL_MERCHANT_ID: MERCHANT, ZARINPAL_MODE: "production" })).getZarinpalConfig()).toMatchObject({ baseUrl: "https://payment.zarinpal.com", mode: "production" });
    expect((await load({ ZARINPAL_MERCHANT_ID: MERCHANT, ZARINPAL_BASE_URL: "http://localhost:3199/" })).getZarinpalConfig()?.baseUrl).toBe("http://localhost:3199");
  });
});
