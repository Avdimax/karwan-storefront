// Payment orchestration: start an attempt for an order, settle the gateway callback.
// Money rules: the amount ALWAYS comes from Order.totalIrr in our DB; a payment only counts after a
// server-side verify; the order moves PENDING_PAYMENT -> PAID in the same transaction that marks the
// Payment PAID, guarded so a replayed callback is a no-op.
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getEnv } from "@/env";
import { canTransition, storedValuesFor } from "@/lib/orders/lifecycle";
import {
  auditRequestBody,
  getZarinpalConfig,
  requestPayment,
  startPayUrl,
  verifyPayment,
  type ZarinpalConfig,
} from "./zarinpal";

export type PaymentStatus = "INITIATED" | "PAID" | "FAILED" | "CANCELLED";

/** ZarinPal max is 100,000,000 Toman (errorList -41) = 1,000,000,000 Rial. */
const MAX_AMOUNT_IRR = 1_000_000_000;

export const AUTHORITY_RE = /^[A-Za-z0-9]{8,64}$/;

/** Rials as an integer, or null when the stored total cannot be charged. */
export function orderAmountIrr(totalIrr: number): number | null {
  const n = Math.round(totalIrr);
  return Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT_IRR ? n : null;
}

const toJson = (v: unknown): Prisma.InputJsonValue =>
  (v === undefined || v === null ? {} : JSON.parse(JSON.stringify(v))) as Prisma.InputJsonValue;

/** Absolute callback URL: NEXT_PUBLIC_SITE_URL when set, otherwise the origin of this request (dev). */
export function callbackUrlFor(req: Request): string {
  const site = getEnv().NEXT_PUBLIC_SITE_URL;
  const origin = site ? new URL(site).origin : new URL(req.url).origin;
  return `${origin}/payments/callback`;
}

/* ---------------- start ---------------- */

export type StartResult =
  | { ok: true; url: string }
  | { ok: false; status: number; error: string };

export async function startPayment(
  order: { id: number; code: string; email: string; phone: string | null; status: string; totalIrr: number },
  callbackUrl: string,
  config: ZarinpalConfig | null = getZarinpalConfig()
): Promise<StartResult> {
  if (!config) return { ok: false, status: 503, error: "پرداخت آنلاین هنوز فعال نشده است؛ سفارش شما ثبت شده و با شما هماهنگ می‌کنیم." };
  if (order.status !== "PENDING_PAYMENT") {
    return { ok: false, status: 409, error: "این سفارش در وضعیت «در انتظار پرداخت» نیست." };
  }
  const amountIrr = orderAmountIrr(order.totalIrr);
  if (amountIrr === null) return { ok: false, status: 422, error: "مبلغ این سفارش برای پرداخت آنلاین مجاز نیست." };

  // The docs do not describe re-using an authority, so every attempt gets a fresh one.
  const mobile = order.phone && /^09\d{9}$/.test(order.phone.trim()) ? order.phone.trim() : undefined;
  const input = {
    amountIrr,
    callbackUrl,
    description: `سفارش کاروان ${order.code}`,
    metadata: { email: order.email, order_id: order.code, ...(mobile && { mobile }) },
    config,
  };
  const r = await requestPayment(input);
  if (!r.ok) {
    console.error(`zarinpal request failed for ${order.code}: code=${r.code ?? "none"}`);
    return { ok: false, status: r.unreachable ? 502 : 422, error: r.messageFa };
  }
  try {
    await db.payment.create({
      data: {
        orderId: order.id,
        authority: r.authority,
        amountIrr,
        status: "INITIATED",
        fee: null,
        requestRaw: toJson({ request: auditRequestBody(input), response: r.raw }),
      },
    });
  } catch (e) {
    console.error("payment create failed:", e instanceof Error ? e.message : e);
    return { ok: false, status: 500, error: "ثبت پرداخت با خطا روبه‌رو شد؛ لطفاً دوباره تلاش کنید." };
  }
  return { ok: true, url: startPayUrl(config, r.authority) };
}

/* ---------------- callback ---------------- */

export type SettleOutcome =
  | { kind: "paid"; orderCode: string; refId: string | null; cardPan: string | null; replay: boolean }
  | { kind: "cancelled"; orderCode: string }
  | { kind: "failed"; orderCode: string | null; messageFa: string }
  /** gateway unreachable: nothing was decided, reloading the page verifies again */
  | { kind: "pending"; orderCode: string; messageFa: string }
  | { kind: "unknown" };

const customerNote = (refId: string | null) =>
  refId ? `پرداخت از طریق زرین‌پال تأیید شد. شماره پیگیری: ${refId}` : "پرداخت از طریق زرین‌پال تأیید شد.";

/**
 * Handles `?Authority=..&Status=..`. Safe to call any number of times for the same authority.
 * Status is advisory only: money is confirmed by verify, never by Status=OK.
 */
export async function settleCallback(
  authority: string | undefined,
  status: string | undefined,
  config: ZarinpalConfig | null = getZarinpalConfig()
): Promise<SettleOutcome> {
  if (!authority || !AUTHORITY_RE.test(authority)) return { kind: "unknown" };
  const payment = await db.payment.findUnique({ where: { authority }, include: { order: true } });
  if (!payment) return { kind: "unknown" };
  const orderCode = payment.order.code;

  if (payment.status === "PAID") {
    return { kind: "paid", orderCode, refId: payment.refId, cardPan: payment.cardPan, replay: true };
  }

  if (status !== "OK") {
    // NOK: cancelled or failed at the bank. Only an untouched attempt is downgraded.
    await db.payment.updateMany({
      where: { id: payment.id, status: "INITIATED" },
      data: { status: "CANCELLED", verifyRaw: toJson({ callbackStatus: status ?? null }) },
    });
    return { kind: "cancelled", orderCode };
  }

  if (!config) return { kind: "pending", orderCode, messageFa: "پرداخت آنلاین موقتاً غیرفعال است؛ چند دقیقه بعد همین صفحه را دوباره باز کنید." };

  // Amount from our DB; refuse if the attempt no longer matches the order total.
  const expected = orderAmountIrr(payment.order.totalIrr);
  if (expected === null || expected !== payment.amountIrr) {
    await db.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: { status: "FAILED", verifyRaw: toJson({ rejected: "amount mismatch" }) },
    });
    return { kind: "failed", orderCode, messageFa: "مبلغ پرداخت با مبلغ سفارش مطابقت ندارد؛ با پشتیبانی تماس بگیرید." };
  }

  const v = await verifyPayment({ amountIrr: payment.amountIrr, authority, config });
  if (!v.ok) {
    if (v.unreachable) return { kind: "pending", orderCode, messageFa: v.messageFa };
    // The gateway says not paid. Keep FAILED re-verifiable: only a verify of 100/101 can ever make it PAID.
    await db.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: { status: "FAILED", verifyRaw: toJson(v.raw) },
    });
    return { kind: "failed", orderCode, messageFa: v.messageFa };
  }

  // Verified. One transaction: Payment -> PAID (once) and Order PENDING_PAYMENT -> PAID with its event.
  const won = await db.$transaction(async (tx) => {
    const upd = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: {
        status: "PAID",
        refId: v.refId,
        cardPan: v.cardPan,
        fee: v.fee !== null ? Math.round(v.fee) : null,
        verifyRaw: toJson(v.raw),
        verifiedAt: new Date(),
      },
    });
    if (upd.count !== 1) return false; // a concurrent callback already settled it
    const order = await tx.order.findUnique({ where: { id: payment.orderId } });
    if (order && canTransition(order.status, "PAID")) {
      // Optimistic guard, same pattern as the admin status route.
      const moved = await tx.order.updateMany({
        where: { id: order.id, status: { in: storedValuesFor("PENDING_PAYMENT") } },
        data: { status: "PAID" },
      });
      if (moved.count === 1) {
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: "PAID",
            note: `zarinpal authority ${authority}${v.alreadyVerified ? " (verify 101)" : ""}`,
            noteFa: customerNote(v.refId),
            actor: "zarinpal",
          },
        });
      }
    }
    // else: money arrived for an order that already moved on (cancelled / paid by another attempt).
    // The Payment row is PAID; the admin order page flags the inconsistency.
    return true;
  });
  return { kind: "paid", orderCode, refId: v.refId, cardPan: v.cardPan, replay: !won };
}
