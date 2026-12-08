"use client";

// Account — look up one order by code + email, plus localStorage wishlist.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Heart, Loader2, LogOut, Package, Search } from "lucide-react";
import { STORE_META, type StoreId } from "@/components/storefront/shared";
import type { WishItem } from "@/lib/wishlist";
import { statusLabelFa } from "@/lib/orders/lifecycle";
import { PriceTag } from "@/components/kit/PriceTag";
import { toPersianDigits } from "@/lib/i18n-dir";

interface OrderRow {
  code: string;
  status: string;
  items: Array<{ store: string; externalId: string; title: string; titleFa: string | null; qty: number }>;
  landedUsd: number;
  totalIrr: number;
  createdAt: string;
}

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

interface Me {
  phoneMasked: string;
  name: string | null;
  email: string | null;
}
interface MyOrder {
  code: string;
  status: string;
  statusLabel: string;
  items: Array<{ store: string; externalId: string; title: string; titleFa: string | null; qty: number }>;
  totalIrr: number;
  createdAt: string;
}

const STATUS_STYLE_FALLBACK = "bg-paper text-ink";
const cardCls = "rounded-xl border border-border bg-card p-5";
const fieldCls = "h-12 w-full rounded-xl border border-border bg-card px-4 text-sm outline-none focus:border-saffron";
const btnCls =
  "inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-saffron px-6 text-sm font-bold text-ink hover:opacity-90 disabled:opacity-50";

async function postJson(url: string, body?: unknown): Promise<{ ok: boolean; json: { error?: string } & Record<string, unknown> }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
    return { ok: r.ok, json: await r.json().catch(() => ({})) };
  } catch {
    return { ok: false, json: { error: "ارتباط با سرور برقرار نشد." } };
  }
}

/** Signed-in view: profile, order list, claim-an-order, logout. Orders come only from the session's customerId. */
function CustomerArea({ me }: { me: Me }) {
  const router = useRouter();
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [name, setName] = useState(me.name ?? "");
  const [email, setEmail] = useState(me.email ?? "");
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [claimCode, setClaimCode] = useState("");
  const [claimEmail, setClaimEmail] = useState("");
  const [claimMsg, setClaimMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);
  const [outBusy, setOutBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const r = await fetch("/api/account/orders", { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "دریافت سفارش‌ها ممکن نشد.");
      setOrders(j.orders as MyOrder[]);
      setOrdersError(null);
    } catch (e) {
      setOrdersError(e instanceof Error ? e.message : "دریافت سفارش‌ها ممکن نشد.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    void loadOrders();
  }, [loadOrders]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileBusy) return;
    setProfileBusy(true);
    setProfileMsg(null);
    const { ok, json } = await postJson("/api/account/profile", { name, email });
    setProfileBusy(false);
    setProfileMsg(ok ? { ok: true, text: "اطلاعات ذخیره شد." } : { ok: false, text: json.error ?? "ذخیره ممکن نشد." });
  };

  const claim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claimBusy || !claimCode.trim() || !claimEmail.includes("@")) return;
    setClaimBusy(true);
    setClaimMsg(null);
    const { ok, json } = await postJson("/api/account/claim", { code: claimCode.trim(), email: claimEmail.trim() });
    setClaimBusy(false);
    if (ok) {
      setClaimMsg({ ok: true, text: "سفارش به حساب شما اضافه شد." });
      setClaimCode("");
      setClaimEmail("");
      void loadOrders();
    } else {
      setClaimMsg({ ok: false, text: json.error ?? "افزودن سفارش ممکن نشد." });
    }
  };

  const logout = async () => {
    setOutBusy(true);
    await postJson("/api/auth/logout");
    router.push("/"); // header re-checks /api/auth/me on navigation
    router.refresh();
  };

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <p className="text-sm text-ink">
          وارد شده با شماره <bdi dir="ltr" data-testid="account-phone" className="font-semibold">{toPersianDigits(me.phoneMasked)}</bdi>
        </p>
        <button
          onClick={() => void logout()}
          disabled={outBusy}
          className="mr-auto inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:border-ink hover:text-ink disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          خروج از حساب
        </button>
      </div>

      <h2 className="mt-8 text-xl font-bold text-ink">سفارش‌های من</h2>
      {ordersError ? (
        <p className={`mt-3 ${cardCls} text-sm text-destructive`}>{ordersError}</p>
      ) : orders === null ? (
        <p className="mt-3 text-sm text-muted-foreground">در حال بارگذاری…</p>
      ) : orders.length === 0 ? (
        <p className={`mt-3 ${cardCls} text-sm text-muted-foreground`}>هنوز سفارشی در حساب شما ثبت نشده است.</p>
      ) : (
        <ul className="mt-3 space-y-3" aria-label="سفارش‌های من">
          {orders.map((o) => (
            <li key={o.code} data-testid="my-order" className={cardCls}>
              <div className="flex flex-wrap items-center gap-3">
                <span dir="ltr" className="text-lg font-bold tracking-wide text-ink">{o.code}</span>
                <span className={`rounded-full px-3 py-1 text-xs ${STATUS_STYLE[o.status] ?? STATUS_STYLE_FALLBACK}`}>{o.statusLabel}</span>
                <span className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("fa-IR")}</span>
                <span className="mr-auto font-bold text-ink">
                  {Math.round(o.totalIrr / 10).toLocaleString("fa-IR")} <span className="text-xs font-normal text-muted-foreground">تومان</span>
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {o.items.map((it) => (
                  <span key={`${it.store}-${it.externalId}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs text-ink">
                    <span className={`h-1.5 w-1.5 rounded-full ${STORE_META[it.store as StoreId]?.dot ?? "bg-muted-foreground"}`} aria-hidden />
                    {(it.titleFa ?? it.title).slice(0, 40)} × {it.qty.toLocaleString("fa-IR")}
                  </span>
                ))}
              </div>
              <Link href={`/track?code=${o.code}`} className="mt-3 inline-block text-sm text-turquoise hover:underline">
                رهگیری این سفارش ←
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className={cardCls}>
          <h2 className="text-lg font-bold text-ink">اطلاعات من</h2>
          <div className="mt-4 grid gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-label="نام" placeholder="نام و نام خانوادگی" className={fieldCls} />
            <input
              dir="ltr"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="ایمیل حساب"
              placeholder="you@email.com"
              className={`${fieldCls} text-left`}
            />
            <button type="submit" disabled={profileBusy} className={btnCls}>
              {profileBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              ذخیره
            </button>
            {profileMsg && (
              <p role="status" className={`text-sm ${profileMsg.ok ? "text-emerald-700" : "text-destructive"}`}>{profileMsg.text}</p>
            )}
          </div>
        </form>

        <form onSubmit={claim} className={cardCls}>
          <h2 className="text-lg font-bold text-ink">افزودن سفارش قبلی به حساب</h2>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            اگر پیش‌تر بدون ورود خرید کرده‌اید، کد سفارش و ایمیل ثبت‌شده در آن را وارد کنید.
          </p>
          <div className="mt-4 grid gap-3">
            <input dir="ltr" value={claimCode} onChange={(e) => setClaimCode(e.target.value)} placeholder="KRW-XXXXXX" aria-label="کد سفارش برای افزودن" className={`${fieldCls} text-left uppercase`} />
            <input dir="ltr" type="email" value={claimEmail} onChange={(e) => setClaimEmail(e.target.value)} placeholder="you@email.com" aria-label="ایمیل سفارش برای افزودن" className={`${fieldCls} text-left`} />
            <button type="submit" disabled={claimBusy} className={btnCls}>
              {claimBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              افزودن سفارش
            </button>
            {claimMsg && (
              <p role="status" className={`text-sm ${claimMsg.ok ? "text-emerald-700" : "text-destructive"}`}>{claimMsg.text}</p>
            )}
          </div>
        </form>
      </div>
    </>
  );
}

export default function AccountPage() {
  // undefined = still checking, null = guest
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { customer: null }))
      .then((d: { customer: Me | null }) => setMe(d.customer))
      .catch(() => setMe(null));
  }, []);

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

      {me === undefined && <p className="mt-6 text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {me && <CustomerArea me={me} />}

      {me === null && (
        <>
      <p className="mt-2 text-sm text-muted-foreground">
        برای دیدن جزئیات سفارش، کد سفارش و ایمیل ثبت‌شده هنگام خرید را وارد کنید.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        <Link href="/login" className="text-turquoise hover:underline">با شماره موبایل وارد شوید</Link>{" "}
        تا همه سفارش‌هایتان یک‌جا باشد.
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
              {statusLabelFa(order.status)}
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

        </>
      )}

      {/* wishlist */}
      <div id="wishlist" className="mt-14">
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
