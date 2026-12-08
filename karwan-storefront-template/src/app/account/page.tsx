"use client";

// Account — look up one order by code + email, plus localStorage wishlist.
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Heart, Loader2, Package, Search } from "lucide-react";
import { STORE_META, type StoreId } from "@/components/storefront/shared";
import type { WishItem } from "@/lib/wishlist";
import { PriceTag } from "@/components/kit/PriceTag";

interface OrderRow {
  code: string;
  status: string;
  items: Array<{ store: string; externalId: string; title: string; titleFa: string | null; qty: number }>;
  landedUsd: number;
  totalIrr: number;
  createdAt: string;
}

const STATUS_FA: Record<string, string> = {
  PENDING_PAYMENT: "در انتظار پرداخت",
  PAID: "پرداخت‌شده",
  PROCESSING: "در حال پردازش",
  SHIPPED: "ارسال‌شده",
  DELIVERED: "تحویل داده شد",
  CANCELLED: "لغو شده",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING_PAYMENT: "bg-saffron/15 text-ink",
  PAID: "bg-emerald-100 text-emerald-700",
  PROCESSING: "bg-paper text-ink",
  SHIPPED: "bg-lapis text-white",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-destructive/10 text-destructive",
};

const WISH_KEY = "karwan-wishlist";
function subscribeWishlist(cb: () => void) {
  window.addEventListener("karwan-wishlist-change", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("karwan-wishlist-change", cb);
    window.removeEventListener("storage", cb);
  };
}
const wishRaw = () => {
  try {
    return window.localStorage.getItem(WISH_KEY) ?? "[]";
  } catch {
    return "[]";
  }
};

export default function AccountPage() {
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const raw = useSyncExternalStore(subscribeWishlist, wishRaw, () => "[]");
  const wishlist = useMemo<WishItem[]>(() => {
    try {
      return JSON.parse(raw) as WishItem[];
    } catch {
      return [];
    }
  }, [raw]);

  const lookup = async () => {
    if (!code.trim() || !email.includes("@") || busy) return;
    setBusy(true);
    setError(null);
    setOrder(null);
    try {
      const qs = new URLSearchParams({ code: code.trim(), email: email.trim() });
      const r = await fetch(`/api/orders?${qs.toString()}`);
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json.error ?? "سفارش پیدا نشد.");
      setOrder(json as OrderRow);
    } catch (e) {
      setError(e instanceof Error ? e.message : "سفارش پیدا نشد.");
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    "h-12 w-full rounded-xl border border-border bg-card px-4 text-sm outline-none focus:border-saffron";

  return (
    <div dir="rtl" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">حساب من</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        برای دیدن جزئیات سفارش، کد سفارش و ایمیل ثبت‌شده هنگام خرید را وارد کنید.
      </p>

      <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input
          dir="ltr"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void lookup()}
          placeholder="KRW-XXXXXX"
          aria-label="کد سفارش"
          className={`${inputCls} text-left uppercase`}
        />
        <input
          dir="ltr"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void lookup()}
          placeholder="you@email.com"
          aria-label="ایمیل ثبت‌شده در سفارش"
          className={`${inputCls} text-left`}
        />
        <button
          onClick={() => void lookup()}
          disabled={busy}
          className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-saffron px-6 text-sm font-bold text-ink hover:opacity-90 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
          نمایش سفارش
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-border bg-card p-8 text-center">
          <Package className="mx-auto h-8 w-8 text-muted-foreground/40" aria-hidden />
          <p className="mt-3 font-bold text-ink">{error}</p>
          <p className="mt-1 text-sm text-muted-foreground">کد سفارش و ایمیل را دوباره بررسی کنید.</p>
        </div>
      )}

      {order && (
        <div className="mt-8 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span dir="ltr" className="text-lg font-bold tracking-wide text-ink">{order.code}</span>
            <span className={`rounded-full px-3 py-1 text-xs ${STATUS_STYLE[order.status] ?? "bg-paper text-ink"}`}>
              {STATUS_FA[order.status] ?? order.status}
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(order.createdAt).toLocaleDateString("fa-IR")}
            </span>
            <span className="mr-auto font-bold text-ink">
              {Math.round(order.totalIrr / 10).toLocaleString("fa-IR")}{" "}
              <span className="text-xs font-normal text-muted-foreground">تومان</span>
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {order.items.map((it) => (
              <span key={`${it.store}-${it.externalId}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs text-ink">
                <span className={`h-1.5 w-1.5 rounded-full ${STORE_META[it.store as StoreId]?.dot ?? "bg-muted-foreground"}`} aria-hidden />
                {(it.titleFa ?? it.title).slice(0, 40)} × {it.qty.toLocaleString("fa-IR")}
              </span>
            ))}
          </div>
          <Link href={`/track?code=${order.code}`} className="mt-3 inline-block text-sm text-turquoise hover:underline">
            رهگیری این سفارش ←
          </Link>
        </div>
      )}

      {/* wishlist */}
      <div className="mt-14">
        <h2 className="text-xl font-bold text-ink">علاقه‌مندی‌ها</h2>
        {wishlist.length === 0 ? (
          <p className="mt-3 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            با زدن قلب روی هر کالا، آن را اینجا می‌بینید. این فهرست فقط در مرورگر شما ذخیره می‌شود.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {wishlist.map((w) => (
              <Link
                key={`${w.store}-${w.externalId}`}
                href={`/product/${w.store}/${encodeURIComponent(w.externalId)}`}
                className="group flex flex-col rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-ink/40"
              >
                {w.image && (
                   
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
