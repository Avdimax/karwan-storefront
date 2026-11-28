// Landed-cost model (mirrors 01-Research-Feasibility doc §3):
//   landed = item + intlShipping + customs + serviceFee
//   intlShipping = max(8% of item, $5)      — air small-parcel from offshore hub
//   customs      = 15% of (item + shipping) — import duty & clearance
//   serviceFee   = max(7% of item, $2)      — platform + last-mile
// Constants are config, not code: tune here when trade terms change.

export interface LandedBreakdown {
  item: number;
  shipping: number;
  customs: number;
  service: number;
  total: number;
}

const SHIPPING_RATE = 0.08;
const SHIPPING_MIN = 5;
const CUSTOMS_RATE = 0.15;
const SERVICE_RATE = 0.07;
const SERVICE_MIN = 2;

export function landedCost(itemUsd: number): LandedBreakdown {
  const shipping = Math.max(itemUsd * SHIPPING_RATE, SHIPPING_MIN);
  const customs = (itemUsd + shipping) * CUSTOMS_RATE;
  const service = Math.max(itemUsd * SERVICE_RATE, SERVICE_MIN);
  return {
    item: r2(itemUsd),
    shipping: r2(shipping),
    customs: r2(customs),
    service: r2(service),
    total: r2(itemUsd + shipping + customs + service),
  };
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function landedTotal(itemUsd: number | null): number | null {
  if (itemUsd === null || !Number.isFinite(itemUsd)) return null;
  return landedCost(itemUsd).total;
}
