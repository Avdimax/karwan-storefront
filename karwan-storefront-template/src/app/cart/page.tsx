"use client";

// Cart — qty steppers, landed estimates, FX snapshot, checkout CTA.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import {
  cartCount,
  cartLandedUsd,
  cartSubtotalUsd,
  useCart,
} from "@/lib/cart-store";
import { landedCost } from "@/lib/landed";
import { STORE_META, type FxPayload } from "@/components/storefront/shared";
import { PriceTag } from "@/components/kit/PriceTag";
import { Ticker } from "@/components/kit/Ticker";

export default function CartPage() {
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const [fx, setFx] = useState<FxPayload | null>(null);

  useEffect(() => {
    fetch("/api/fx")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: FxPayload | null) => j && setFx(j))
      .catch(() => {});
  }, []);

  const subtotal = cartSubtotalUsd(items);
  const landed = cartLandedUsd(items);
  const usdIrr = fx?.usdIrr ?? null;

  return (
    <div className="min-h-[70vh]">
      <Ticker
        entries={[
          {
            text: usdIrr ? `RATE SNAPSHOT 1$ = ${Math.round(usdIrr).toLocaleString("en-US")} IRR` : "FETCHING RATE…",
            live: true,
          },
          { text: "LANDED = ITEM + FREIGHT + CUSTOMS + SERVICE" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="num-chip">✳ CART / سبد</p>
        <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">
          Your caravan <span className="text-gold">({cartCount(items)})</span>
        </h1>

        {items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-14 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground/40" aria-hidden />
            <p className="font-display mt-4 text-xl font-bold text-ink">The caravan is empty.</p>
            <p dir="rtl" className="font-fa mt-1 text-sm text-muted-foreground">هنوز کالایی اضافه نکرده‌اید</p>
            <Link
              href="/collections"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-paper hover:bg-gold hover:text-ink"
            >
              start shopping <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
            {/* lines */}
            <div className="space-y-4">
              {items.map((it) => {
                const meta = STORE_META[it.store];
                const lc = it.priceUsd !== null ? landedCost(it.priceUsd) : null;
                return (
                  <div key={`${it.store}-${it.externalId}`} className="flex gap-4 rounded-2xl border border-border bg-card p-4">
                    <Link href={`/product/${it.store}/${encodeURIComponent(it.externalId)}`} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.image} alt="" className="h-24 w-24 rounded-xl border border-border object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${meta.badge}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden />{meta.label}
                        </span>
                        <span className="font-mono2 text-[9px] text-muted-foreground">{it.externalId.slice(0, 12)}</span>
                        <button
                          onClick={() => remove(it.store, it.externalId)}
                          className="ml-auto rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label="remove item"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                      <Link href={`/product/${it.store}/${encodeURIComponent(it.externalId)}`}>
                        <p className="mt-1.5 line-clamp-2 text-sm font-medium text-ink hover:underline decoration-gold underline-offset-2">
                          {it.title}
                        </p>
                        {it.titleFa && (
                          <p dir="rtl" className="font-fa mt-0.5 line-clamp-1 text-xs text-muted-foreground">{it.titleFa}</p>
                        )}
                      </Link>
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
                        <div className="flex items-center overflow-hidden rounded-lg border border-border">
                          <button
                            onClick={() => setQty(it.store, it.externalId, it.qty - 1)}
                            className="px-2.5 py-1.5 text-muted-foreground hover:text-ink"
                            aria-label="decrease"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <span className="w-7 text-center font-mono2 text-sm">{it.qty}</span>
                          <button
                            onClick={() => setQty(it.store, it.externalId, it.qty + 1)}
                            className="px-2.5 py-1.5 text-muted-foreground hover:text-ink"
                            aria-label="increase"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>
                        <div className="text-right">
                          <PriceTag priceUsd={it.priceUsd !== null ? it.priceUsd * it.qty : null} size="sm" />
                          {lc && it.priceUsd !== null && (
                            <p className="font-mono2 text-[10px] text-muted-foreground">
                              landed ${(lc.total * it.qty).toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* summary */}
            <aside className="h-max rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-24">
              <p className="num-chip">✳ ORDER SUMMARY</p>
              <div className="mt-4 space-y-2.5 text-sm">
                <Row label="Items subtotal" value={`$${subtotal.toFixed(2)}`} />
                <Row label="Freight + customs + service" value={`$${(landed - subtotal).toFixed(2)}`} muted />
                <div className="border-t border-border pt-3">
                  <div className="flex items-baseline justify-between">
                    <p className="font-display font-bold tracking-widest uppercase text-ink">Landed total</p>
                    <p className="font-display text-2xl font-bold text-gold">${landed.toFixed(2)}</p>
                  </div>
                  {usdIrr && (
                    <p dir="ltr" className="mt-1 text-right font-mono2 text-xs text-muted-foreground">
                      ≈ {Math.round((landed * usdIrr) / 10).toLocaleString("en-US")} Toman
                    </p>
                  )}
                </div>
                {fx && (
                  <p className="font-mono2 text-[9px] tracking-widest uppercase text-muted-foreground/70">
                    snapshot: 1$ = {Math.round(fx.usdIrr).toLocaleString("en-US")} IRR · {fx.source}
                  </p>
                )}
              </div>
              <Link
                href="/checkout"
                className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 font-display text-sm font-bold tracking-widest uppercase text-paper transition-colors hover:bg-gold hover:text-ink"
              >
                checkout <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/collections"
                className="mt-2 block text-center font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground hover:text-ink"
              >
                continue shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className={muted ? "text-muted-foreground" : "text-ink"}>{label}</span>
      <span className={`font-mono2 ${muted ? "text-muted-foreground" : "text-ink"}`}>{value}</span>
    </div>
  );
}
