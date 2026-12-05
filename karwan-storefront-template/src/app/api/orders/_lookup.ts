// Shared order lookup: an order is only revealed when BOTH code and email match.
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

export const NOT_FOUND_FA = "سفارشی با این کد و ایمیل پیدا نشد.";

function safeEq(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export async function findOrderByCodeAndEmail(code: string, email: string) {
  const c = code.toUpperCase().trim();
  const e = email.toLowerCase().trim();
  if (!c || !e || c.length > 32 || e.length > 254) return null;
  const order = await db.order.findUnique({
    where: { code: c },
    include: { events: { orderBy: { createdAt: "asc" } } },
  });
  if (!order || !safeEq(order.email.toLowerCase().trim(), e)) return null;
  return order;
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
