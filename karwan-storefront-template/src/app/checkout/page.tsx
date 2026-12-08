"use client";

// Checkout — 3 steps: details → review → place order; then pay with ZarinPal (when configured).
// Prices come from POST /api/quote; POST /api/orders receives line identity only.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CreditCard, Loader2, PackageCheck } from "lucide-react";
import { cartLandedUsd, cartSubtotalUsd, useCart } from "@/lib/cart-store";
import { STORE_META, type FxPayload } from "@/components/storefront/shared";
import { faNum, useQuote } from "@/components/checkout/useQuote";

const CITIES = ["تهران", "مشهد", "اصفهان", "شیراز", "تبریز", "کرج", "قم", "اهواز", "رشت", "کرمان"];
const STEPS = ["اطلاعات گیرنده", "بازبینی سفارش", "پرداخت"];

const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink transition-opacity hover:opacity-90 disabled:opacity-40";
const btnGhost =
  "inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-3 text-sm text-muted-foreground hover:border-ink hover:text-ink disabled:opacity-40";

export default function CheckoutPage() {
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const [step, setStep] = useState(1);
  const [fx, setFx] = useState<FxPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ code: string; fxAtOrder: number; paymentsAvailable: boolean } | null>(null);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const { quote, loading, error: quoteError } = useQuote(items);

  const [form, setForm] = useState({
    email: "",
    phone: "",
    receiver: "",
    address: "",
    city: "تهران",
    postalCode: "",
    notes: "",
  });

  const [signedIn, setSignedIn] = useState(false);
  // Signed-in customers: prefill from the profile + most recent order. Only fields the visitor has not
  // touched yet are filled, so nothing they typed is overwritten. (The order's owner is set server-side.)
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/account/checkout-profile", { cache: "no-store", signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { signedIn?: boolean; prefill?: Record<string, string> } | null) => {
        if (!j?.signedIn || !j.prefill) return;
        const p = j.prefill;
        setSignedIn(true);
        setForm((f) => ({
          ...f,
          email: f.email || p.email || "",
          phone: f.phone || p.phone || "",
          receiver: f.receiver || p.receiver || "",
          address: f.address || p.address || "",
          postalCode: f.postalCode || p.postalCode || "",
          city: p.city && f.city === "تهران" && !f.address ? p.city : f.city,
        }));
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    fetch("/api/fx")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: FxPayload | null) => j && setFx(j))
      .catch(() => {});
  }, []);

  const usdIrr = quote?.fx.usdIrr ?? fx?.usdIrr ?? 0;
  const estLanded = cartLandedUsd(items);
  const landed = quote ? quote.landedUsd : estLanded;
  const subtotal = quote ? quote.subtotalUsd : cartSubtotalUsd(items);
  const totalToman = quote ? quote.totalToman : Math.round((estLanded * usdIrr) / 10);
  const blocked = quote ? !quote.ok : false;
  const canPay = !!quote && quote.ok && !loading;

  const step1Valid =
    form.email.includes("@") && form.receiver.trim().length > 2 && form.address.trim().length > 5;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: items.map((it) => ({ store: it.store, externalId: it.externalId, qty: it.qty })),
        }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok || json.error) throw new Error(json.error ?? "ثبت سفارش ممکن نشد.");
      setPlaced({ code: json.code, fxAtOrder: json.fxAtOrder, paymentsAvailable: json.paymentsAvailable === true });
      clear();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ثبت سفارش ممکن نشد.");
    } finally {
      setBusy(false);
    }
  };

  const payOnline = async () => {
    if (!placed || payBusy) return;
    setPayBusy(true);
    setPayError(null);
    try {
      const r = await fetch("/api/payments/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: placed.code, email: form.email }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok || !json.url) throw new Error(json.error ?? "شروع پرداخت ممکن نشد.");
      window.location.assign(json.url);
    } catch (e) {
      setPayError(e instanceof Error ? e.message : "شروع پرداخت ممکن نشد.");
      setPayBusy(false);
    }
  };

  /* ---------- success ---------- */
  if (placed) {
    return (
      <div dir="rtl" className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-saffron/20 text-saffron">
          <PackageCheck className="h-8 w-8" aria-hidden />
        </span>
        <h1 className="mt-6 text-3xl font-bold text-ink">سفارش شما ثبت شد</h1>
        <p className="mt-2 text-muted-foreground">نرخ دلار در لحظه ثبت سفارش قفل شد.</p>
        <div className="mt-6 rounded-xl border border-saffron/60 bg-card px-8 py-5">
          <p className="text-xs text-muted-foreground">کد رهگیری (آن را نگه دارید)</p>
          <p dir="ltr" className="mt-1 text-3xl font-bold tracking-wide text-ink">{placed.code}</p>
        </div>
        {placed.paymentsAvailable && (
          <div className="mt-6 w-full max-w-sm">
            <button onClick={() => void payOnline()} disabled={payBusy} className={`w-full ${btnPrimary}`}>
              {payBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
              پرداخت با زرین‌پال
            </button>
            {payError && <p className="mt-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{payError}</p>}
          </div>
        )}
        <div className="mt-6 flex gap-3">
          <Link href={`/track?code=${placed.code}`} className={placed.paymentsAvailable ? btnGhost : btnPrimary}>
            رهگیری سفارش <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/collections" className={btnGhost}>
            ادامه خرید
          </Link>
        </div>
        <p className="mt-6 max-w-md text-xs leading-6 text-muted-foreground">
          {placed.paymentsAvailable
            ? "سفارش تا زمان پرداخت در وضعیت «در انتظار پرداخت» می‌ماند؛ می‌توانید بعداً هم از صفحه رهگیری پرداخت کنید."
            : "پرداخت آنلاین هنوز فعال نشده است؛ سفارش شما با وضعیت «در انتظار پرداخت» ثبت شد و با شما هماهنگ می‌کنیم."}{" "}
          برای رهگیری، کد سفارش و ایمیل ثبت‌شده را وارد کنید. نرخ ثبت‌شده:{" "}
          {faNum(placed.fxAtOrder / 10)} تومان به ازای هر دلار.
        </p>
      </div>
    );
  }

  /* ---------- empty cart ---------- */
  if (items.length === 0) {
    return (
      <div dir="rtl" className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <p className="text-2xl font-bold text-ink">سبد خرید شما خالی است</p>
        <Link href="/collections" className={`mt-6 ${btnPrimary}`}>
          مشاهده کالاها <ArrowLeft className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">تسویه حساب</h1>

      <div className="mt-8 flex flex-wrap items-center gap-2 text-sm">
        {STEPS.map((s, i) => (
          <span key={s} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs ${
                step > i + 1
                  ? "border-saffron bg-saffron text-ink"
                  : step === i + 1
                    ? "border-lapis bg-lapis text-white"
                    : "border-border text-muted-foreground"
              }`}
            >
              {step > i + 1 ? <Check className="h-3.5 w-3.5" aria-hidden /> : (i + 1).toLocaleString("fa-IR")}
            </span>
            <span className={step === i + 1 ? "font-semibold text-ink" : "text-muted-foreground"}>{s}</span>
            {i < 2 && <span className="mx-1 text-border">—</span>}
          </span>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="rounded-xl border border-border bg-card p-6">
          {step === 1 && signedIn && (
            <p data-testid="checkout-prefilled" className="mb-4 rounded-xl bg-saffron/10 px-4 py-2.5 text-xs text-ink">
              اطلاعات حساب شما در فرم وارد شد؛ در صورت نیاز ویرایش کنید.
            </p>
          )}
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="ایمیل" ltr value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="you@email.com" required />
              <Field label="تلفن همراه" ltr value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="09123456789" />
              <Field label="نام و نام خانوادگی گیرنده" value={form.receiver} onChange={(v) => setForm({ ...form, receiver: v })} placeholder="نام گیرنده" required />
              <label className="block">
                <span className="text-xs text-muted-foreground">شهر</span>
                <select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-paper px-3 text-sm outline-none focus:border-saffron"
                >
                  {(CITIES.includes(form.city) ? CITIES : [form.city, ...CITIES]).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <div className="sm:col-span-2">
                <Field label="نشانی" value={form.address} onChange={(v) => setForm({ ...form, address: v })} placeholder="خیابان، پلاک، واحد…" required />
              </div>
              <Field label="کد پستی" ltr value={form.postalCode} onChange={(v) => setForm({ ...form, postalCode: v })} placeholder="۱۰ رقم" />
              <Field label="توضیحات (اختیاری)" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} placeholder="نکته‌ای برای پیک" />
              <button disabled={!step1Valid} onClick={() => setStep(2)} className={`mt-2 sm:col-span-2 ${btnPrimary}`}>
                بازبینی سفارش <ArrowLeft className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                {items.map((it) => {
                  const ql = quote?.lines.find((l) => l.store === it.store && l.externalId === it.externalId);
                  return (
                    <div key={`${it.store}-${it.externalId}`} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                      { }
                      <img src={it.image} alt="" className="h-12 w-12 rounded-lg border border-border object-cover" />
                      <div className="min-w-0 flex-1">
                        <p dir="auto" className="line-clamp-1 text-sm font-medium text-ink">{it.titleFa ?? it.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {STORE_META[it.store].fa} × {it.qty.toLocaleString("fa-IR")}
                        </p>
                        {ql && !ql.ok && <p className="text-xs text-destructive">{ql.messageFa}</p>}
                      </div>
                      <p className="text-sm text-ink">
                        {ql?.ok && usdIrr ? `${faNum(((ql.lineLandedUsd ?? 0) * usdIrr) / 10)} تومان` : "—"}
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="rounded-xl bg-paper px-4 py-3 text-sm">
                <p className="font-semibold text-ink">{form.receiver} · {form.city}</p>
                <p className="text-xs text-muted-foreground">{form.address} {form.postalCode && `· ${form.postalCode}`}</p>
                <p dir="ltr" className="text-right text-xs text-muted-foreground">{form.email} {form.phone && `· ${form.phone}`}</p>
              </div>
              {(blocked || quoteError) && (
                <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {quoteError ?? "برخی کالاها قابل سفارش نیستند؛ لطفاً به سبد خرید برگردید و آن‌ها را حذف کنید."}
                </p>
              )}
              <div className="flex gap-2">
                <button onClick={() => setStep(1)} className={btnGhost}>
                  <ArrowRight className="h-4 w-4" aria-hidden /> ویرایش اطلاعات
                </button>
                <button onClick={() => setStep(3)} disabled={!canPay} className={`flex-1 ${btnPrimary}`}>
                  ادامه به پرداخت <ArrowLeft className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 rounded-xl border border-saffron/60 bg-saffron/10 px-4 py-3.5">
                <CreditCard className="h-5 w-5 text-saffron" aria-hidden />
                <div>
                  <p className="text-sm font-semibold text-ink">درگاه زرین‌پال</p>
                  <p className="text-xs text-muted-foreground">پرداخت به تومان</p>
                </div>
                <p className="mr-auto text-xl font-bold text-ink">
                  {faNum(totalToman)} <span className="text-xs font-normal text-muted-foreground">تومان</span>
                </p>
              </div>
              <p className="text-xs leading-6 text-muted-foreground">
                با زدن این دکمه سفارش شما ثبت و کد رهگیری صادر می‌شود؛ سپس می‌توانید از طریق درگاه زرین‌پال
                پرداخت کنید. مبلغ نهایی را سرور کاروان محاسبه می‌کند و از مرورگر شما دریافت نمی‌شود.
              </p>
              {error && <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
              <div className="flex gap-2">
                <button onClick={() => setStep(2)} disabled={busy} className={btnGhost}>
                  <ArrowRight className="h-4 w-4" aria-hidden /> بازگشت
                </button>
                <button onClick={() => void submit()} disabled={busy || !canPay} className={`flex-1 ${btnPrimary}`}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
                  پرداخت {faNum(totalToman)} تومان
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="h-max rounded-xl border border-border bg-card p-6 lg:sticky lg:top-24">
          <p className="text-base font-bold text-ink">جمع سفارش</p>
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">جمع کالاها (دلار)</span>
              <span dir="ltr" className="text-ink">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">حمل، گمرک و خدمات (دلار)</span>
              <span dir="ltr" className="text-muted-foreground">${(landed - subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-3">
              <span className="font-bold text-ink">مبلغ قابل پرداخت</span>
              <span className="text-xl font-bold text-ink">
                {faNum(totalToman)} <span className="text-xs font-normal text-muted-foreground">تومان</span>
              </span>
            </div>
            {usdIrr > 0 && (
              <p className="text-xs text-muted-foreground">نرخ محاسبه: {faNum(usdIrr / 10)} تومان به ازای هر دلار</p>
            )}
          </div>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            {loading ? "در حال محاسبه قیمت قطعی…" : "نرخ دلار هنگام ثبت سفارش قفل و روی سفارش ذخیره می‌شود."}
          </p>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  ltr = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  ltr?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground">
        {label} {required && <span className="text-saffron">*</span>}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        dir={ltr ? "ltr" : undefined}
        className={`mt-1.5 h-11 w-full rounded-xl border border-border bg-paper px-3.5 text-sm outline-none transition-colors focus:border-saffron ${ltr ? "text-left" : ""}`}
      />
    </label>
  );
}
