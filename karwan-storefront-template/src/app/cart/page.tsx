"use client";

// Cart — qty steppers, server-quoted landed prices in Toman, checkout CTA.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { cartCount, cartLandedUsd, cartSubtotalUsd, useCart } from "@/lib/cart-store";
import { landedCost } from "@/lib/landed";
import { STORE_META, type FxPayload } from "@/components/storefront/shared";
import { Ticker } from "@/components/kit/Ticker";
import { faNum, useQuote } from "@/components/checkout/useQuote";

export default function CartPage() {
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const [fx, setFx] = useState<FxPayload | null>(null);
  const { quote, loading, error } = useQuote(items);

  useEffect(() => {
    fetch("/api/fx")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: FxPayload | null) => j && setFx(j))
      .catch(() => {});
  }, []);

  const usdIrr = quote?.fx.usdIrr ?? fx?.usdIrr ?? null;
  const estLanded = cartLandedUsd(items);
  const landed = quote ? quote.landedUsd : estLanded;
  const subtotal = quote ? quote.subtotalUsd : cartSubtotalUsd(items);
  const toman = quote ? quote.totalToman : usdIrr ? Math.round((estLanded * usdIrr) / 10) : null;
  const blocked = quote ? !quote.ok : false;

  return (
    <div className="min-h-[70vh]" dir="rtl">
      <Ticker
        entries={[
          {
            text: usdIrr ? `نرخ دلار: ${faNum(usdIrr / 10)} تومان` : "در حال دریافت نرخ دلار…",
            live: true,
          },
          { text: "قیمت نهایی = کالا + حمل هوایی + گمرک + کارمزد خدمات" },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-ink">
          سبد خرید <span className="text-saffron">({cartCount(items).toLocaleString("fa-IR")})</span>
        </h1>

        {items.length === 0 ? (
          <div className="mt-10 rounded-xl border border-border bg-card p-14 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground/40" aria-hidden />
            <p className="mt-4 text-xl font-bold text-ink">سبد خرید شما خالی است</p>
            <p className="mt-1 text-sm text-muted-foreground">هنوز کالایی اضافه نکرده‌اید.</p>
            <Link
              href="/collections"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-saffron px-6 py-2.5 text-sm font-bold text-ink hover:opacity-90"
            >
              شروع خرید <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="space-y-4">
              {items.map((it) => {
                const meta = STORE_META[it.store];
                const ql = quote?.lines.find((l) => l.store === it.store && l.externalId === it.externalId);
                const est = it.priceUsd !== null ? landedCost(it.priceUsd).total * it.qty : null;
                const lineLanded = ql?.ok ? (ql.lineLandedUsd ?? null) : est;
                const lineToman = lineLanded !== null && usdIrr ? Math.round((lineLanded * usdIrr) / 10) : null;
                return (
                  <div key={`${it.store}-${it.externalId}`} className="flex gap-4 rounded-xl border border-border bg-card p-4">
                    <Link href={`/product/${it.store}/${encodeURIComponent(it.externalId)}`} className="shrink-0">
                      { }
                      <img src={it.image} alt="" className="h-24 w-24 rounded-xl border border-border object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden />
                          {meta.fa}
                        </span>
                        <button
                          onClick={() => remove(it.store, it.externalId)}
                          className="mr-auto rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label="حذف از سبد"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                      <Link href={`/product/${it.store}/${encodeURIComponent(it.externalId)}`}>
                        <p dir="auto" className="mt-1.5 line-clamp-2 text-sm font-medium text-ink hover:text-turquoise">
                          {it.titleFa ?? it.title}
                        </p>
                      </Link>
                      {ql && !ql.ok && (
                        <p className="mt-1 text-xs text-destructive">{ql.messageFa}</p>
                      )}
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
                        <div dir="ltr" className="flex items-center overflow-hidden rounded-full border border-border">
                          <button
                            onClick={() => setQty(it.store, it.externalId, it.qty - 1)}
                            className="px-3 py-1.5 text-muted-foreground hover:text-ink"
                            aria-label="کم کردن تعداد"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <span className="w-7 text-center text-sm">{it.qty.toLocaleString("fa-IR")}</span>
                          <button
                            onClick={() => setQty(it.store, it.externalId, it.qty + 1)}
                            className="px-3 py-1.5 text-muted-foreground hover:text-ink"
                            aria-label="زیاد کردن تعداد"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>
                        <div className="text-left">
                          {lineToman !== null ? (
                            <p className={`text-base font-bold text-ink ${ql?.ok ? "" : "opacity-70"}`}>
                              {faNum(lineToman)} <span className="text-xs font-normal text-muted-foreground">تومان</span>
                            </p>
                          ) : (
                            <p className="text-sm text-muted-foreground">—</p>
                          )}
                          <p className="text-[11px] text-muted-foreground">قیمت نهایی با حمل و گمرک</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="h-max rounded-xl border border-border bg-card p-6 lg:sticky lg:top-24">
              <p className="text-base font-bold text-ink">خلاصه سفارش</p>
              <div className="mt-4 space-y-2.5 text-sm">
                <Row label="جمع کالاها (دلار)" value={`$${subtotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
                <Row
                  label="حمل، گمرک و خدمات (دلار)"
                  value={`$${(landed - subtotal).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  muted
                />
                <div className="border-t border-border pt-3">
                  <div className="flex items-baseline justify-between">
                    <p className="font-bold text-ink">مبلغ قابل پرداخت</p>
                    <p className="text-2xl font-bold text-ink">
                      {toman !== null ? faNum(toman) : "—"}{" "}
                      <span className="text-xs font-normal text-muted-foreground">تومان</span>
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {loading
                      ? "در حال محاسبه قیمت قطعی…"
                      : quote
                        ? "قیمت قطعی محاسبه‌شده توسط کاروان"
                        : "برآورد اولیه؛ قیمت قطعی هنگام ثبت سفارش محاسبه می‌شود"}
                  </p>
                </div>
                {error && <p className="text-xs text-destructive">{error}</p>}
                {blocked && (
                  <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    برخی کالاها قابل سفارش نیستند؛ لطفاً آن‌ها را از سبد حذف کنید.
                  </p>
                )}
              </div>
              {blocked ? (
                <span className="mt-6 flex cursor-not-allowed items-center justify-center rounded-full bg-saffron/40 px-6 py-3.5 text-sm font-bold text-ink">
                  ادامه و ثبت سفارش
                </span>
              ) : (
                <Link
                  href="/checkout"
                  className="mt-6 flex items-center justify-center gap-2 rounded-full bg-saffron px-6 py-3.5 text-sm font-bold text-ink transition-opacity hover:opacity-90"
                >
                  ادامه و ثبت سفارش <ArrowLeft className="h-4 w-4" aria-hidden />
                </Link>
              )}
              <Link href="/collections" className="mt-3 block text-center text-sm text-turquoise hover:underline">
                ادامه خرید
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
      <span dir="ltr" className={muted ? "text-muted-foreground" : "text-ink"}>{value}</span>
    </div>
  );
}
