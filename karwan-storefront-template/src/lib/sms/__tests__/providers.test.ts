import { afterEach, describe, expect, it, vi } from "vitest";
import { createConsoleProvider } from "../console";
import { createKavenegarProvider } from "../kavenegar";
import { createSmsIrProvider } from "../smsir";
import { resolveSmsProvider, type SmsEnv } from "../index";
import { SmsConfigError, SmsError } from "../types";

const jsonRes = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const baseEnv: SmsEnv = {
  SMS_PROVIDER: undefined,
  SMS_BASE_URL: undefined,
  KAVENEGAR_API_KEY: undefined,
  KAVENEGAR_TEMPLATE: undefined,
  SMSIR_API_KEY: undefined,
  SMSIR_TEMPLATE_ID: undefined,
  SMSIR_CODE_PARAM: undefined,
};

afterEach(() => vi.restoreAllMocks());

describe("console provider", () => {
  it("logs the code outside production", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await createConsoleProvider("development").sendOtp("09123456789", "123456");
    expect(log).toHaveBeenCalledWith(expect.stringContaining("123456"));
  });
  it("refuses to exist in production", () => {
    expect(() => createConsoleProvider("production")).toThrow(SmsConfigError);
    expect(() => createConsoleProvider("production")).toThrow(/production/);
  });
});

describe("kavenegar", () => {
  const cfg = { apiKey: "SECRET-KEY-123", template: "karwan-otp", baseUrl: "http://sms.test" };

  it("posts receptor/token/template to verify/lookup.json", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonRes({ return: { status: 200, message: "تایید شد" }, entries: [{ messageid: 1 }] })
    );
    await createKavenegarProvider(cfg).sendOtp("09123456789", "654321");
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe("http://sms.test/v1/SECRET-KEY-123/verify/lookup.json");
    expect(init?.method).toBe("POST");
    const body = new URLSearchParams(String(init?.body));
    expect(body.get("receptor")).toBe("09123456789");
    expect(body.get("token")).toBe("654321");
    expect(body.get("template")).toBe("karwan-otp");
  });

  it("maps provider errors to a Persian message without leaking the key", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonRes({ return: { status: 418, message: "اعتبار کافی نیست" } }, 418));
    const err = await createKavenegarProvider(cfg).sendOtp("09123456789", "1").catch((e) => e);
    expect(err).toBeInstanceOf(SmsError);
    expect(err.messageFa).toMatch(/ارسال پیامک/);
    expect(err.detail).toContain("418");
    expect(JSON.stringify([err.message, err.detail, err.messageFa])).not.toContain("SECRET-KEY-123");
  });

  it("reports a bad receptor distinctly", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonRes({ return: { status: 411 } }, 411));
    const err = await createKavenegarProvider(cfg).sendOtp("09123456789", "1").catch((e) => e);
    expect(err.messageFa).toMatch(/شماره/);
  });

  it("fails safely on garbage, wrong shapes, timeouts", async () => {
    const p = createKavenegarProvider(cfg);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("<html>502</html>", { status: 502 }));
    await expect(p.sendOtp("09123456789", "1")).rejects.toBeInstanceOf(SmsError);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(jsonRes({ nope: true }));
    await expect(p.sendOtp("09123456789", "1")).rejects.toBeInstanceOf(SmsError);
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"));
    await expect(p.sendOtp("09123456789", "1")).rejects.toBeInstanceOf(SmsError);
  });

  it("passes an abort signal (timeout)", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonRes({ return: { status: 200 } }));
    await createKavenegarProvider(cfg).sendOtp("09123456789", "1");
    expect(f.mock.calls[0]![1]?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("smsir", () => {
  const cfg = { apiKey: "SECRET-KEY-456", templateId: 123456, baseUrl: "http://sms.test/" };

  it("posts the verify payload with x-api-key", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonRes({ status: 1, message: "موفق", data: { messageId: 5, cost: 1 } }));
    await createSmsIrProvider(cfg).sendOtp("09123456789", "654321");
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe("http://sms.test/v1/send/verify");
    expect((init?.headers as Record<string, string>)["x-api-key"]).toBe("SECRET-KEY-456");
    expect(JSON.parse(String(init?.body))).toEqual({
      mobile: "09123456789",
      templateId: 123456,
      parameters: [{ name: "Code", value: "654321" }],
    });
  });

  it("uses a custom placeholder name", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonRes({ status: 1 }));
    await createSmsIrProvider({ ...cfg, codeParam: "CODE" }).sendOtp("09123456789", "1");
    expect(JSON.parse(String(f.mock.calls[0]![1]?.body)).parameters[0].name).toBe("CODE");
  });

  it("treats body status != 1 as failure (even with HTTP 200)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonRes({ status: 102, message: "no credit" }));
    const err = await createSmsIrProvider(cfg).sendOtp("09123456789", "1").catch((e) => e);
    expect(err).toBeInstanceOf(SmsError);
    expect(JSON.stringify([err.message, err.messageFa])).not.toContain("SECRET-KEY-456");
  });

  it("fails safely on network errors and bad shapes", async () => {
    const p = createSmsIrProvider(cfg);
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(p.sendOtp("09123456789", "1")).rejects.toBeInstanceOf(SmsError);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(jsonRes([1, 2]));
    await expect(p.sendOtp("09123456789", "1")).rejects.toBeInstanceOf(SmsError);
  });
});

describe("resolveSmsProvider", () => {
  it("defaults to console in dev and fails closed in production", () => {
    expect(resolveSmsProvider(baseEnv, "development").name).toBe("console");
    expect(() => resolveSmsProvider(baseEnv, "production")).toThrow(SmsConfigError);
    expect(() => resolveSmsProvider({ ...baseEnv, SMS_PROVIDER: "console" }, "production")).toThrow(/not allowed/);
  });
  it("validates provider settings", () => {
    expect(() => resolveSmsProvider({ ...baseEnv, SMS_PROVIDER: "kavenegar" }, "production")).toThrow(/KAVENEGAR_API_KEY/);
    expect(() => resolveSmsProvider({ ...baseEnv, SMS_PROVIDER: "smsir", SMSIR_API_KEY: "k", SMSIR_TEMPLATE_ID: "abc" }, "production")).toThrow(/SMSIR_TEMPLATE_ID/);
    expect(resolveSmsProvider({ ...baseEnv, SMS_PROVIDER: "kavenegar", KAVENEGAR_API_KEY: "k", KAVENEGAR_TEMPLATE: "t" }, "production").name).toBe("kavenegar");
    expect(resolveSmsProvider({ ...baseEnv, SMS_PROVIDER: "smsir", SMSIR_API_KEY: "k", SMSIR_TEMPLATE_ID: "99" }, "production").name).toBe("smsir");
  });
});
