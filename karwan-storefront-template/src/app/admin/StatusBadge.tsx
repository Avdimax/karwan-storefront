import { normalizeStatus, statusLabelFa, type OrderStatus } from "@/lib/orders/lifecycle";

const TONE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-saffron/20 text-ink",
  PAID: "bg-turquoise/15 text-turquoise",
  PURCHASED: "bg-turquoise/15 text-turquoise",
  SHIPPED_INTL: "bg-lapis/10 text-lapis",
  IN_CUSTOMS: "bg-lapis/10 text-lapis",
  OUT_FOR_DELIVERY: "bg-lapis/10 text-lapis",
  DELIVERED: "bg-turquoise text-white",
  CANCELLED: "bg-destructive/10 text-destructive",
  REFUNDED: "bg-destructive/10 text-destructive",
};

export function StatusBadge({ status }: { status: string }) {
  const n = normalizeStatus(status);
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${n ? TONE[n] : "bg-paper-soft text-ink"}`}>
      {statusLabelFa(status)}
    </span>
  );
}
