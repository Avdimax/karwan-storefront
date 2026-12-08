// ZarinPal payment gateway v4 client (server-only: reads the merchant id from env).
// Docs: https://www.zarinpal.com/docs/paymentGateway/connectToGateway.html
//       https://www.zarinpal.com/docs/paymentGateway/errorList.html
//       https://www.zarinpal.com/docs/paymentGateway/sandBox.html
//
//   request:  POST {base}/pg/v4/payment/request.json   -> data.code 100 + data.authority
//   redirect: GET  {base}/pg/StartPay/{authority}
//   callback: ?Authority=...&Status=OK|NOK  (verify ONLY when OK)
//   verify:   POST {base}/pg/v4/payment/verify.json    -> data.code 100 (verified) | 101 (already verified)
//
// Amounts are Rials (currency "IRR"). The merchant id is never logged or returned.
import { z } from "zod";
import { getEnv } from "@/env";

export const ZARINPAL_TIMEOUT_MS = 15_000;
const PRODUCTION_BASE = "https://payment.zarinpal.com";
const SANDBOX_BASE = "https://sandbox.zarinpal.com";

export interface ZarinpalConfig {
  merchantId: string;
  /** scheme + host (+ port) without a trailing slash */
  baseUrl: string;
  mode: "sandbox" | "production";
}

/** Config from env, or null when payments are not configured (checkout then works without them). */
export function getZarinpalConfig(): ZarinpalConfig | null {
  const e = getEnv();
  const id = e.ZARINPAL_MERCHANT_ID;
  if (!id) return null;
  if (id.length !== 36) {
    console.warn("zarinpal: ZARINPAL_MERCHANT_ID must be 36 characters; online payment disabled");
    return null;
  }
  const base = e.ZARINPAL_BASE_URL ?? (e.ZARINPAL_MODE === "production" ? PRODUCTION_BASE : SANDBOX_BASE);
  return { merchantId: id, baseUrl: base.replace(/\/+$/, ""), mode: e.ZARINPAL_MODE };
}

export const paymentsAvailable = (): boolean => getZarinpalConfig() !== null;

export function startPayUrl(config: ZarinpalConfig, authority: string): string {
  return `${config.baseUrl}/pg/StartPay/${encodeURIComponent(authority)}`;
}

/** Persian messages for the documented codes (errorList page). */
const MESSAGES_FA: Record<number, string> = {
  [-9]: "اطلاعات ارسالی به درگاه معتبر نیست.",
  [-10]: "درگاه پرداخت فعلاً در دسترس نیست (پذیرنده یا آی‌پی معتبر نیست).",
  [-11]: "درگاه پرداخت فعلاً فعال نیست.",
  [-12]: "تعداد تلاش‌ها زیاد بود؛ چند دقیقه بعد دوباره امتحان کنید.",
  [-13]: "سقف تراکنش درگاه پر شده است؛ بعداً دوباره امتحان کنید.",
  [-14]: "نشانی بازگشت با دامنه ثبت‌شده در درگاه مطابقت ندارد.",
  [-15]: "درگاه پرداخت موقتاً در دسترس نیست.",
  [-16]: "درگاه پرداخت موقتاً در دسترس نیست.",
  [-17]: "درگاه پرداخت موقتاً در دسترس نیست.",
  [-18]: "درگاه پرداخت برای این سایت مجاز نیست.",
  [-19]: "درگاه پرداخت برای این سایت مجاز نیست.",
  [-40]: "پارامتر اضافی ارسالی به درگاه معتبر نیست.",
  [-41]: "مبلغ سفارش از سقف مجاز درگاه (۱۰۰ میلیون تومان) بیشتر است.",
  [-50]: "مبلغ پرداخت‌شده با مبلغ سفارش یکسان نیست.",
  [-51]: "پرداخت ناموفق بود.",
  [-52]: "خطای غیرمنتظره‌ای در درگاه رخ داد؛ با پشتیبانی تماس بگیرید.",
  [-53]: "این پرداخت متعلق به این فروشگاه نیست.",
  [-54]: "شناسه پرداخت نامعتبر است.",
  [-55]: "تراکنش پیدا نشد.",
  101: "این پرداخت قبلاً تأیید شده است.",
};
const FALLBACK_FA = "درگاه پرداخت پاسخ نامعتبر داد؛ لطفاً دوباره تلاش کنید.";
const UNREACHABLE_FA = "ارتباط با درگاه پرداخت برقرار نشد؛ لطفاً چند لحظه بعد دوباره تلاش کنید.";

export function zarinpalMessageFa(code: number | undefined | null): string {
  return (code !== undefined && code !== null && MESSAGES_FA[code]) || FALLBACK_FA;
}

/* ---------------- response parsing ---------------- */

const num = z.coerce.number();
const envelope = z.object({
  data: z.union([z.array(z.unknown()), z.object({}).passthrough()]).optional().nullable(),
  errors: z.union([z.array(z.unknown()), z.object({}).passthrough()]).optional().nullable(),
});

const requestData = z.object({ code: num, authority: z.string().min(1).max(100).optional() }).passthrough();
const verifyData = z
  .object({
    code: num,
    ref_id: z.union([z.string(), z.number()]).optional().nullable(),
    card_pan: z.string().optional().nullable(),
    card_hash: z.string().optional().nullable(),
    fee: num.optional().nullable(),
  })
  .passthrough();
const errorObj = z.object({ code: num.optional() }).passthrough();

/** error code from `errors` (object, or non-empty array of objects) */
function errorCode(errors: unknown): number | undefined {
  const first = Array.isArray(errors) ? errors[0] : errors;
  const p = errorObj.safeParse(first);
  return p.success ? p.data.code : undefined;
}

async function post(config: ZarinpalConfig, path: string, body: Record<string, unknown>): Promise<unknown | null> {
  try {
    const res = await fetch(`${config.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ merchant_id: config.merchantId, ...body }),
      signal: AbortSignal.timeout(ZARINPAL_TIMEOUT_MS),
      cache: "no-store",
    });
    // ZarinPal reports business errors as 4xx with a JSON body: parse regardless of status.
    return await res.json();
  } catch {
    return null; // network error, timeout or non-JSON body; details deliberately not logged (no secrets)
  }
}

/* ---------------- request ---------------- */

export interface RequestPaymentInput {
  amountIrr: number;
  callbackUrl: string;
  description: string;
  metadata?: { mobile?: string; email?: string; order_id?: string };
  config?: ZarinpalConfig;
}

export type RequestPaymentResult =
  | { ok: true; authority: string; fee: number | null; raw: unknown }
  | { ok: false; code: number | null; messageFa: string; unreachable: boolean; raw: unknown };

/** Safe copy of the request body for the audit trail (no merchant id). */
export function auditRequestBody(i: RequestPaymentInput) {
  return { amount: i.amountIrr, currency: "IRR", callback_url: i.callbackUrl, description: i.description, metadata: i.metadata ?? {} };
}

export async function requestPayment(input: RequestPaymentInput): Promise<RequestPaymentResult> {
  const config = input.config ?? getZarinpalConfig();
  if (!config) return { ok: false, code: null, messageFa: "پرداخت آنلاین هنوز فعال نشده است.", unreachable: false, raw: null };
  if (!Number.isInteger(input.amountIrr) || input.amountIrr <= 0) {
    return { ok: false, code: -9, messageFa: zarinpalMessageFa(-9), unreachable: false, raw: null };
  }
  const json = await post(config, "/pg/v4/payment/request.json", {
    amount: input.amountIrr,
    currency: "IRR",
    callback_url: input.callbackUrl,
    description: input.description,
    ...(input.metadata && Object.keys(input.metadata).length > 0 && { metadata: input.metadata }),
  });
  if (json === null) return { ok: false, code: null, messageFa: UNREACHABLE_FA, unreachable: true, raw: null };
  const env = envelope.safeParse(json);
  if (!env.success) return { ok: false, code: null, messageFa: FALLBACK_FA, unreachable: false, raw: json };
  const data = requestData.safeParse(env.data.data);
  if (data.success && data.data.code === 100 && data.data.authority) {
    const rawFee = data.data.fee;
    const fee = typeof rawFee === "number" ? rawFee : null;
    return { ok: true, authority: data.data.authority, fee, raw: json };
  }
  const code = data.success ? data.data.code : errorCode(env.data.errors);
  return { ok: false, code: code ?? null, messageFa: zarinpalMessageFa(code), unreachable: false, raw: json };
}

/* ---------------- verify ---------------- */

export interface VerifyPaymentInput {
  amountIrr: number;
  authority: string;
  config?: ZarinpalConfig;
}

export type VerifyPaymentResult =
  | {
      ok: true;
      /** true when the gateway answered 101 (a previous verify already succeeded) */
      alreadyVerified: boolean;
      refId: string | null;
      cardPan: string | null;
      cardHash: string | null;
      fee: number | null;
      raw: unknown;
    }
  // the gateway answered and said the payment is NOT verified
  | { ok: false; unreachable: false; code: number | null; messageFa: string; raw: unknown }
  // no usable answer (timeout, network, garbage): outcome unknown, safe to verify again later
  | { ok: false; unreachable: true; code: null; messageFa: string; raw: unknown };

/** Single attempt, no retries: the caller decides (verify is idempotent at the gateway: 100 then 101). */
export async function verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
  const config = input.config ?? getZarinpalConfig();
  if (!config) return { ok: false, unreachable: true, code: null, messageFa: "پرداخت آنلاین هنوز فعال نشده است.", raw: null };
  const json = await post(config, "/pg/v4/payment/verify.json", {
    amount: input.amountIrr,
    authority: input.authority,
  });
  if (json === null) return { ok: false, unreachable: true, code: null, messageFa: UNREACHABLE_FA, raw: null };
  const env = envelope.safeParse(json);
  if (!env.success) return { ok: false, unreachable: true, code: null, messageFa: FALLBACK_FA, raw: json };
  const data = verifyData.safeParse(env.data.data);
  if (data.success && (data.data.code === 100 || data.data.code === 101)) {
    const d = data.data;
    return {
      ok: true,
      alreadyVerified: d.code === 101,
      refId: d.ref_id === undefined || d.ref_id === null || d.ref_id === "" ? null : String(d.ref_id),
      cardPan: d.card_pan ?? null,
      cardHash: d.card_hash ?? null,
      fee: d.fee ?? null,
      raw: json,
    };
  }
  const code = data.success ? data.data.code : errorCode(env.data.errors);
  if (code === undefined) return { ok: false, unreachable: true, code: null, messageFa: FALLBACK_FA, raw: json };
  return { ok: false, unreachable: false, code, messageFa: zarinpalMessageFa(code), raw: json };
}
