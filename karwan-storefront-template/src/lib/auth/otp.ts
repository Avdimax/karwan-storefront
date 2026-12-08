// SMS one-time codes. Only HMAC(code bound to the phone) is stored. Rules:
//   - 6 digits from crypto.randomInt, valid 2 minutes, at most 5 guesses per code (counted BEFORE comparing,
//     atomically, so parallel guesses cannot exceed the limit), single use
//   - a new request invalidates the previous code; 60 s resend cooldown and 5 codes/hour per phone are
//     enforced from the OtpCode table (holds across processes); in-memory per-IP / per-phone limits on top
//   - responses never depend on whether the phone already has an account
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { rateLimitKey } from "@/lib/rate-limit";
import { SmsConfigError, SmsError, getSmsProvider } from "@/lib/sms";
import { hmac, safeEqual } from "./crypto";

export const OTP_TTL_MS = 2 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_S = 60;
export const OTP_HOURLY_CAP = 5;

export type OtpFailure = { ok: false; status: number; error: string; reason: string; retryAfter?: number };
export type OtpRequestResult = { ok: true; resendIn: number; expiresIn: number } | OtpFailure;

const fail = (status: number, reason: string, error: string, retryAfter?: number): OtpFailure => ({ ok: false, status, reason, error, retryAfter });
const TOO_MANY_FA = "تعداد درخواست‌ها زیاد است؛ چند دقیقه بعد دوباره امتحان کنید.";

export const generateCode = (): string => String(randomInt(0, 1_000_000)).padStart(6, "0");
export const hashCode = (phone: string, code: string): string => hmac("otp", `${phone}:${code}`);
export const hashIp = (ip: string): string => hmac("ip", ip).slice(0, 32);

export async function requestOtp(phone: string, ip: string): Promise<OtpRequestResult> {
  const ipWait = rateLimitKey("otp-req-ip", ip, 10, 10 * 60_000);
  if (ipWait) return fail(429, "rate_ip", TOO_MANY_FA, ipWait);
  const phoneWait = rateLimitKey("otp-req-phone", phone, 8, 60 * 60_000);
  if (phoneWait) return fail(429, "rate_phone", TOO_MANY_FA, phoneWait);

  let provider;
  try {
    provider = getSmsProvider();
  } catch (e) {
    if (!(e instanceof SmsConfigError)) throw e;
    console.error(`auth: ${e.message}`);
    return fail(503, "sms_config", "ورود با پیامک موقتاً در دسترس نیست.");
  }

  const code = generateCode();
  const now = Date.now();
  const created = await db.$transaction(async (tx) => {
    // serialise concurrent requests for the same phone so cooldown / cap cannot be raced
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"otp:" + phone}))`;
    const last = await tx.otpCode.findFirst({ where: { phone }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
    if (last) {
      const wait = Math.ceil((last.createdAt.getTime() + OTP_RESEND_COOLDOWN_S * 1000 - now) / 1000);
      if (wait > 0) return fail(429, "cooldown", `برای دریافت کد جدید ${wait} ثانیه صبر کنید.`, wait);
    }
    const hourAgo = new Date(now - 60 * 60_000);
    const inLastHour = await tx.otpCode.count({ where: { phone, createdAt: { gt: hourAgo } } });
    if (inLastHour >= OTP_HOURLY_CAP) return fail(429, "hourly_cap", TOO_MANY_FA, 15 * 60);
    await tx.otpCode.updateMany({ where: { phone, consumedAt: null }, data: { consumedAt: new Date(now) } });
    await tx.otpCode.deleteMany({ where: { expiresAt: { lt: new Date(now - 24 * 60 * 60_000) } } });
    return tx.otpCode.create({
      data: { phone, codeHash: hashCode(phone, code), expiresAt: new Date(now + OTP_TTL_MS), ipHash: hashIp(ip) },
      select: { id: true },
    });
  });
  if ("ok" in created) return created;

  try {
    await provider.sendOtp(phone, code);
  } catch (e) {
    // the code was never delivered: drop it so the customer can retry immediately
    await db.otpCode.delete({ where: { id: created.id } }).catch(() => {});
    if (e instanceof SmsError) {
      console.error(`auth: sms delivery failed (${e.detail})`);
      return fail(502, "sms_failed", e.messageFa);
    }
    console.error("auth: sms delivery failed (unexpected error)");
    return fail(502, "sms_failed", "ارسال پیامک ممکن نشد؛ لطفاً چند لحظه بعد دوباره تلاش کنید.");
  }
  return { ok: true, resendIn: OTP_RESEND_COOLDOWN_S, expiresIn: OTP_TTL_MS / 1000 };
}

export type OtpVerifyResult = { ok: true; customerId: number } | OtpFailure;
const INVALID_FA = "کد واردشده نادرست یا منقضی شده است.";
const LOCKED_FA = "تعداد تلاش‌های ناموفق بیش از حد مجاز بود؛ لطفاً کد جدید دریافت کنید.";

export async function verifyOtp(phone: string, code: string, ip: string): Promise<OtpVerifyResult> {
  const ipWait = rateLimitKey("otp-verify-ip", ip, 30, 10 * 60_000);
  if (ipWait) return fail(429, "rate_ip", TOO_MANY_FA, ipWait);
  const phoneWait = rateLimitKey("otp-verify-phone", phone, 20, 10 * 60_000);
  if (phoneWait) return fail(429, "rate_phone", TOO_MANY_FA, phoneWait);

  const now = new Date();
  const row = await db.otpCode.findFirst({
    where: { phone, consumedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
    select: { id: true, codeHash: true },
  });
  if (!row) return fail(400, "no_active_code", INVALID_FA);

  // Count the attempt first (atomic, bounded by the where clause), then compare.
  let attempts: number;
  try {
    const u = await db.otpCode.update({
      where: { id: row.id, consumedAt: null, attempts: { lt: OTP_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    attempts = u.attempts;
  } catch {
    return fail(400, "locked", LOCKED_FA);
  }

  if (!safeEqual(row.codeHash, hashCode(phone, code))) {
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await db.otpCode.updateMany({ where: { id: row.id, consumedAt: null }, data: { consumedAt: now } });
      return fail(400, "locked", LOCKED_FA);
    }
    return fail(400, "wrong_code", INVALID_FA);
  }

  const customerId = await db.$transaction(async (tx) => {
    const used = await tx.otpCode.updateMany({ where: { id: row.id, consumedAt: null, expiresAt: { gt: new Date() } }, data: { consumedAt: new Date() } });
    if (used.count !== 1) return null; // lost a race with another verify / expiry: single use holds
    const c = await tx.customer.upsert({
      where: { phone },
      create: { phone, lastLoginAt: new Date() },
      update: { lastLoginAt: new Date() },
      select: { id: true },
    });
    return c.id;
  });
  if (customerId === null) return fail(400, "replayed", INVALID_FA);
  return { ok: true, customerId };
}
