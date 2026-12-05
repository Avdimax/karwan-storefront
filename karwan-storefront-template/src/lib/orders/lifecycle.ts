// Order lifecycle: statuses, allowed transitions, Persian labels. Pure (no I/O) so it
// is shared by the admin UI, route handlers, customer tracking and tests.

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "PURCHASED",
  "SHIPPED_INTL",
  "IN_CUSTOMS",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The happy-path stages, in order (used for the customer progress line). */
export const FLOW_STATUSES: readonly OrderStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "PURCHASED",
  "SHIPPED_INTL",
  "IN_CUSTOMS",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

/** Legacy values written by earlier versions of the app. */
const LEGACY: Record<string, OrderStatus> = {
  PROCESSING: "PAID", // paid, purchase from the source store not yet confirmed
  SHIPPED: "SHIPPED_INTL",
};

export function isOrderStatus(s: unknown): s is OrderStatus {
  return typeof s === "string" && (ORDER_STATUSES as readonly string[]).includes(s);
}

/** Maps any stored value (including legacy ones) to a canonical status, or null if unknown. */
export function normalizeStatus(s: string): OrderStatus | null {
  if (isOrderStatus(s)) return s;
  return LEGACY[s] ?? null;
}

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["PURCHASED", "CANCELLED", "REFUNDED"],
  PURCHASED: ["SHIPPED_INTL", "CANCELLED", "REFUNDED"],
  SHIPPED_INTL: ["IN_CUSTOMS", "REFUNDED"],
  IN_CUSTOMS: ["OUT_FOR_DELIVERY", "REFUNDED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

/** Allowed next statuses from `from` (legacy values are normalised first). */
export function nextStatuses(from: string): OrderStatus[] {
  const f = normalizeStatus(from);
  return f ? [...TRANSITIONS[f]] : [];
}

export function canTransition(from: string, to: string): boolean {
  if (!isOrderStatus(to)) return false;
  return nextStatuses(from).includes(to);
}

export const STATUS_LABEL_FA: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "در انتظار پرداخت",
  PAID: "پرداخت‌شده",
  PURCHASED: "خریداری از فروشگاه مبدأ",
  SHIPPED_INTL: "ارسال بین‌المللی",
  IN_CUSTOMS: "در گمرک",
  OUT_FOR_DELIVERY: "در مسیر تحویل",
  DELIVERED: "تحویل داده شد",
  CANCELLED: "لغو شده",
  REFUNDED: "بازپرداخت شده",
};

/** Short customer-facing explanation of each status. */
export const STATUS_DESC_FA: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "سفارش ثبت شد و منتظر تأیید پرداخت است.",
  PAID: "پرداخت شما تأیید شد و سفارش در صف خرید قرار گرفت.",
  PURCHASED: "کالا از فروشگاه مبدأ خریداری شد و در انتظار ارسال است.",
  SHIPPED_INTL: "بسته از فروشگاه مبدأ ارسال شد و در مسیر ایران است.",
  IN_CUSTOMS: "بسته به ایران رسیده و در حال ترخیص از گمرک است.",
  OUT_FOR_DELIVERY: "بسته ترخیص شد و برای تحویل به نشانی شما در راه است.",
  DELIVERED: "بسته به دست شما رسید. از خرید شما سپاسگزاریم.",
  CANCELLED: "این سفارش لغو شد.",
  REFUNDED: "مبلغ سفارش به شما بازگردانده شد.",
};

export function statusLabelFa(s: string): string {
  const n = normalizeStatus(s);
  return n ? STATUS_LABEL_FA[n] : s;
}

export function statusDescFa(s: string): string {
  const n = normalizeStatus(s);
  return n ? STATUS_DESC_FA[n] : "";
}

/** True once the parcel has left the source store (carrier + tracking number may be shown). */
export function hasShippedInternationally(s: string): boolean {
  const n = normalizeStatus(s);
  return n !== null && ["SHIPPED_INTL", "IN_CUSTOMS", "OUT_FOR_DELIVERY", "DELIVERED"].includes(n);
}

/** All raw DB values that count as `status` (canonical value plus legacy aliases). */
export function storedValuesFor(status: OrderStatus): string[] {
  return [status, ...Object.entries(LEGACY).filter(([, v]) => v === status).map(([k]) => k)];
}
