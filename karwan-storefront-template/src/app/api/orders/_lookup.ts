// Shared order lookup: an order is only revealed when BOTH code and email match.
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { paymentsAvailable } from "@/lib/payments/zarinpal";

export const NOT_FOUND_FA = "سفارشی با این کد و ایمیل پیدا نشد.";

function safeEq(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

const orderInclude = {
  events: { orderBy: { createdAt: "asc" as const } },
  // public projection: only the gateway reference of the successful payment, never card data
  payments: { where: { status: "PAID" }, orderBy: { verifiedAt: "asc" as const }, take: 1, select: { refId: true } },
};

export async function findOrderByCodeAndEmail(code: string, email: string) {
  const c = code.toUpperCase().trim();
  const e = email.toLowerCase().trim();
  if (!c || !e || c.length > 32 || e.length > 254) return null;
  const order = await db.order.findUnique({ where: { code: c }, include: orderInclude });
  if (!order || !safeEq(order.email.toLowerCase().trim(), e)) return null;
  return order;
}

/** Signed-in customers need no email for their own orders: ownership comes from the session's customerId. */
export async function findOrderForCustomer(code: string, customerId: number) {
  const c = code.toUpperCase().trim();
  if (!c || c.length > 32) return null;
  return db.order.findFirst({ where: { code: c, customerId }, include: orderInclude });
}

interface StoredLine {
  store?: string;
  externalId?: string;
  title?: string;
  titleFa?: string | null;
  image?: string;
  qty?: number;
  unitUsd?: number;
}

export function publicItems(itemsJson: string) {
  try {
    return (JSON.parse(itemsJson) as StoredLine[]).map((l) => ({
      store: l.store ?? "",
      externalId: l.externalId ?? "",
      title: l.title ?? "",
      titleFa: l.titleFa ?? null,
      qty: l.qty ?? 1,
      priceUsd: l.unitUsd ?? null,
    }));
  } catch {
    return [];
  }
}

/** Public payment projection: availability + the ZarinPal reference of a successful payment (nothing else). */
export function publicPayment(order: { status: string; payments: Array<{ refId: string | null }> }) {
  return {
    paymentsAvailable: order.status === "PENDING_PAYMENT" && paymentsAvailable(),
    payment: order.payments[0] ? { refId: order.payments[0].refId } : null,
  };
}
