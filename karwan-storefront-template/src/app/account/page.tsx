"use client";

// Account — orders lookup by email (demo auth) + localStorage wishlist.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Heart, Loader2, Package, Search } from "lucide-react";
import { STORE_META, type StoreId } from "@/components/storefront/shared";
import { readWishlist, type WishItem } from "@/lib/wishlist";
import { PriceTag } from "@/components/kit/PriceTag";

interface OrderRow {
  code: string;
  status: string;
  items: Array<{ store: string; externalId: string; title: string; qty: number; priceUsd: number | null }>;
  subtotalUsd: number;
  landedUsd: number;
  totalIrr: number;
  createdAt: string;
  receiver: string;
  city: string;
}

const STATUS_STYLE: Record<string, string> = {
  PENDING_PAYMENT: "bg-gold/15 text-ink",
  PAID: "bg-emerald-100 text-emerald-700",
  PROCESSING: "bg-paper-soft text-ink",
  SHIPPED: "bg-ink text-paper",
  DELIVERED: "bg-live/20 text-emerald-700",
  CANCELLED: "bg-destructive/10 text-destructive",
};

export default function AccountPage() {
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [wishlist, setWishlist] = useState<WishItem[]>([]);

  const refreshWishlist = useCallback(() => setWishlist(readWishlist()), []);
  useEffect(() => {
    refreshWishlist();
    window.addEventListener("karwan-wishlist-change", refreshWishlist);
    return () => window.removeEventListener("karwan-wishlist-change", refreshWishlist);
  }, [refreshWishlist]);

  const lookup = async () => {
    if (!email.includes("@") || busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/orders?email=${encodeURIComponent(email)}`);
      const json = await r.json();
      setOrders(json.orders ?? []);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="num-chip">✳ ACCOUNT / حساب</p>
      <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">Your caravan history</h1>
      <p dir="rtl" className="font-fa mt-2 text-sm text-muted-foreground">
        نسخه دمو: با ایمیل سفارش‌ها را ببینید (احراز هویت کامل در فاز بعد)
      </p>

      {/* lookup */}
      <div className="mt-8 flex max-w-lg items-center overflow-hidden rounded-full border-2 border-ink bg-card">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void lookup()}
          placeholder="orders@you.com"
          aria-label="email used at checkout"
          className="h-12 w-full bg-transparent px-4 text-sm outline-none"
        />
        <button
          onClick={() => void lookup()}
          disabled={busy}
          className="m-1 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-paper hover:bg-gold hover:text-ink disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Search className="h-3.5 w-3.5" aria-hidden />}
          find
        </button>
      </div>

      {/* orders */}
      {orders !== null && (
        <div className="mt-8 space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center">
              <Package className="mx-auto h-8 w-8 text-muted-foreground/40" aria-hidden />
              <p className="mt-3 font-display font-bold text-ink">No orders for this email yet.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Place one from the cart — it lands here with a KRW- code.
              </p>
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.code} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-lg font-bold tracking-wide text-ink">{o.code}</span>
                  <span className={`rounded-lg px-2.5 py-1 font-mono2 text-[10px] tracking-widest ${STATUS_STYLE[o.status] ?? "bg-paper-soft text-ink"}`}>
                    {o.status}
                  </span>
                  <span className="font-mono2 text-[10px] text-muted-foreground">
                    {new Date(o.createdAt).toLocaleString("en-US")}
                  </span>
                  <span className="ml-auto font-display font-bold text-gold">
                    ${o.landedUsd.toFixed(2)}
                    <span className="ml-2 font-mono2 text-xs font-normal text-muted-foreground">
                      ≈ {Math.round(o.totalIrr / 10).toLocaleString("en-US")} T
                    </span>
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {o.items.map((it) => (
                    <span key={`${it.store}-${it.externalId}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs text-ink">
                      <span className={`h-1.5 w-1.5 rounded-full ${STORE_META[it.store as StoreId]?.dot ?? "bg-muted-foreground"}`} aria-hidden />
                      {it.title.slice(0, 40)} × {it.qty}
                    </span>
                  ))}
                </div>
                <Link
                  href={`/track?code=${o.code}`}
                  className="mt-3 inline-flex items-center gap-1.5 font-mono2 text-[10px] tracking-widest uppercase text-gold hover:underline"
                >
                  track this order →
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {/* wishlist */}
      <div className="mt-14">
        <p className="num-chip">✳ WISHLIST / علاقه‌مندی‌ها</p>
        {wishlist.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Tap the heart on any product card — wishlist lives in your browser for this demo.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {wishlist.map((w) => (
              <Link
                key={`${w.store}-${w.externalId}`}
                href={`/product/${w.store}/${encodeURIComponent(w.externalId)}`}
                className="group flex flex-col rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-ink/40"
              >
                {w.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={w.image} alt="" className="mb-3 aspect-square w-full rounded-xl border border-border object-cover" />
                )}
                <Heart className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden />
                <p className="mt-1.5 line-clamp-2 text-sm font-medium text-ink">{w.title}</p>
                {w.titleFa && (
                  <p dir="rtl" className="font-fa mt-0.5 line-clamp-1 text-xs text-muted-foreground">{w.titleFa}</p>
                )}
                <div className="mt-auto pt-2">
                  <PriceTag priceUsd={w.priceUsd ?? null} size="sm" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
