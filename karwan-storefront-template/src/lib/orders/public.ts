// Customer-safe projection of an order: never includes internal notes, actors or sourceOrderRef.
import {
  FLOW_STATUSES,
  STATUS_LABEL_FA,
  hasShippedInternationally,
  normalizeStatus,
  statusDescFa,
  statusLabelFa,
} from "./lifecycle";

interface OrderLike {
  status: string;
  createdAt: Date;
  updatedAt: Date;
  carrier: string | null;
  trackingNumber: string | null;
  events: Array<{ toStatus: string; noteFa: string | null; createdAt: Date }>;
}

export interface TimelineEntry {
  status: string;
  label: string;
  description: string;
  note: string | null;
  at: Date;
}

export function buildPublicTracking(order: OrderLike) {
  const norm = normalizeStatus(order.status);
  const events = [...order.events].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const timeline: TimelineEntry[] = [
    {
      status: "PENDING_PAYMENT",
      label: STATUS_LABEL_FA.PENDING_PAYMENT,
      description: statusDescFa("PENDING_PAYMENT"),
      note: null,
      at: order.createdAt,
    },
  ];
  for (const e of events) {
    timeline.push({
      status: e.toStatus,
      label: statusLabelFa(e.toStatus),
      description: statusDescFa(e.toStatus),
      note: e.noteFa,
      at: e.createdAt,
    });
  }
  // Legacy rows were moved by hand without events: still show where they are.
  if (events.length === 0 && order.status !== "PENDING_PAYMENT") {
    timeline.push({
      status: order.status,
      label: statusLabelFa(order.status),
      description: statusDescFa(order.status),
      note: null,
      at: order.updatedAt,
    });
  }

  return {
    status: order.status,
    statusLabel: statusLabelFa(order.status),
    statusDescription: statusDescFa(order.status),
    stage: norm ? FLOW_STATUSES.indexOf(norm) : -1,
    stages: FLOW_STATUSES.map((s) => ({ status: s, label: STATUS_LABEL_FA[s] })),
    cancelled: norm === "CANCELLED",
    refunded: norm === "REFUNDED",
    timeline,
    shipping:
      hasShippedInternationally(order.status) && (order.carrier || order.trackingNumber)
        ? { carrier: order.carrier, trackingNumber: order.trackingNumber }
        : null,
  };
}
