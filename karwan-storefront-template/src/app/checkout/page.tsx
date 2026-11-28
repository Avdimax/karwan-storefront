"use client";

// Checkout — 3 steps: details → review → payment (ZarinPal placeholder).
// Creates a real Order row via POST /api/orders and shows the KRW- tracking code.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CreditCard, Loader2, PackageCheck } from "lucide-react";
import { cartLandedUsd, cartSubtotalUsd, useCart } from "@/lib/cart-store";
import { STORE_META, type FxPayload } from "@/components/storefront/shared";

const CITIES = ["Tehran", "Mashhad", "Isfahan", "Shiraz", "Tabriz", "Karaj", "Qom", "Ahvaz", "Rasht", "Kerman"];

export default function CheckoutPage() {
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const [step, setStep] = useState(1);
  const [fx, setFx] = useState<FxPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderCode, setOrderCode] = useState<string | null>(null);

  const [form, setForm] = useState({
    email: "",
    phone: "",
    receiver: "",
    address: "",
    city: "Tehran",
    postalCode: "",
    notes: "",
  });

  useEffect(() => {
    fetch("/api/fx")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: FxPayload | null) => j && setFx(j))
      .catch(() => {});
  }, []);

  const subtotal = cartSubtotalUsd(items);
  const landed = cartLandedUsd(items);
  const usdIrr = fx?.usdIrr ?? 0;
  const totalToman = Math.round((landed * usdIrr) / 10);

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
          items: items.map((it) => ({
            store: it.store,
            externalId: it.externalId,
            title: it.title,
            titleFa: it.titleFa,
            image: it.image,
            qty: it.qty,
            priceUsd: it.priceUsd,
          })),
          landedUsd: landed,
          fxAtOrder: usdIrr,
          totalIrr: Math.round(landed * usdIrr),
        }),
      });
      const json = await r.json();
      if (!r.ok || json.error) throw new Error(json.error ?? "order failed");
      setOrderCode(json.code);
      clear();
      setStep(4);
    } catch (e) {
      setError(e instanceof Error ? e.message : "order failed");
    } finally {
      setBusy(false);
    }
  };

  /* ---------- success ---------- */
  if (orderCode) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold/20 text-gold">
          <PackageCheck className="h-8 w-8" aria-hidden />
        </span>
        <p className="num-chip mt-6">✳ ORDER PLACED</p>
        <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">
          Your caravan <span className="text-gold-grad">is rolling.</span>
        </h1>
        <p dir="rtl" className="font-fa mt-2 text-muted-foreground">سفارش شما ثبت شد — نرخ دلار در لحظه ثبت قفل شد</p>
        <div className="mt-6 rounded-2xl border border-gold/60 bg-card px-8 py-5">
          <p className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">tracking code</p>
          <p className="font-display mt-1 text-3xl font-bold tracking-wide text-ink">{orderCode}</p>
        </div>
        <div className="mt-6 flex gap-3">
          <Link
            href={`/track?code=${orderCode}`}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-paper hover:bg-gold hover:text-ink"
          >
            track order <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
          <Link
            href="/collections"
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-ink hover:border-gold"
          >
            keep shopping
          </Link>
        </div>
        <p className="mt-6 max-w-md text-xs leading-5 text-muted-foreground">
          Payment is marked <span className="font-mono2">PENDING_PAYMENT</span> — production wires
          this step to ZarinPal&apos;s redirect flow. The rate snapshot (
          {Math.round(usdIrr).toLocaleString("en-US")} IRR/$) is stored on the order row.
        </p>
      </div>
    );
  }

  /* ---------- empty cart ---------- */
  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <p className="font-display-caps text-3xl font-bold text-ink">Nothing to check out.</p>
        <Link
          href="/collections"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-paper hover:bg-gold hover:text-ink"
        >
          browse collections <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="num-chip">✳ CHECKOUT / تسویه</p>
      <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">Secure the caravan</h1>

      {/* stepper */}
      <div className="mt-8 flex items-center gap-2 font-mono2 text-[10px] tracking-widest uppercase">
        {["details", "review", "payment"].map((s, i) => (
          <span key={s} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                step > i + 1
                  ? "border-gold bg-gold text-ink"
                  : step === i + 1
                    ? "border-ink bg-ink text-paper"
                    : "border-border text-muted-foreground"
              }`}
            >
              {step > i + 1 ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
            </span>
            <span className={step === i + 1 ? "text-ink" : "text-muted-foreground"}>{s}</span>
            {i < 2 && <span className="mx-1 text-border">———</span>}
          </span>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* left: step body */}
        <div className="rounded-2xl border border-border bg-card p-6">
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="you@email.com" required />
              <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="09xx xxx xxxx" />
              <Field label="Receiver full name" value={form.receiver} onChange={(v) => setForm({ ...form, receiver: v })} placeholder="نام گیرنده" required />
              <label className="block">
                <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">City</span>
                <select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-paper px-3 text-sm outline-none focus:border-gold"
                >
                  {CITIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <div className="sm:col-span-2">
                <Field label="Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} placeholder="street, building, unit…" required />
              </div>
              <Field label="Postal code" value={form.postalCode} onChange={(v) => setForm({ ...form, postalCode: v })} placeholder="10 digits" />
              <Field label="Note (optional)" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} placeholder="anything the courier should know" />
              <button
                disabled={!step1Valid}
                onClick={() => setStep(2)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3 font-display text-sm font-bold tracking-widest uppercase text-paper transition-colors hover:bg-gold hover:text-ink disabled:opacity-40 sm:col-span-2"
              >
                review order <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                {items.map((it) => (
                  <div key={`${it.store}-${it.externalId}`} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.image} alt="" className="h-12 w-12 rounded-lg border border-border object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-medium text-ink">{it.title}</p>
                      <p className="font-mono2 text-[10px] text-muted-foreground">
                        {STORE_META[it.store].label} × {it.qty}
                      </p>
                    </div>
                    <p className="font-mono2 text-sm text-ink">
                      {it.priceUsd !== null ? `$${(it.priceUsd * it.qty).toFixed(2)}` : "—"}
                    </p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-paper-soft px-4 py-3 text-sm">
                <p className="font-semibold text-ink">{form.receiver} · {form.city}</p>
                <p className="text-xs text-muted-foreground">{form.address} {form.postalCode && `· ${form.postalCode}`}</p>
                <p className="text-xs text-muted-foreground">{form.email} {form.phone && `· ${form.phone}`}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-5 py-3 font-mono2 text-[11px] tracking-widest uppercase text-muted-foreground hover:border-ink hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> edit details
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3 font-display text-sm font-bold tracking-widest uppercase text-paper transition-colors hover:bg-gold hover:text-ink"
                >
                  proceed to payment <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 rounded-xl border border-gold/60 bg-gold/10 px-4 py-3.5">
                <CreditCard className="h-5 w-5 text-gold" aria-hidden />
                <div>
                  <p className="text-sm font-semibold text-ink">ZarinPal — pay in Toman</p>
                  <p dir="rtl" className="font-fa text-xs text-muted-foreground">درگاه زرین‌پال — پرداخت به تومان</p>
                </div>
                <p className="ml-auto font-display text-xl font-bold text-ink">
                  {totalToman.toLocaleString("en-US")} <span className="text-xs text-muted-foreground">T</span>
                </p>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                This template stops one step before the real gateway: pressing pay records the order
                as <span className="font-mono2">PENDING_PAYMENT</span> in the database and returns a
                KRW- code. In production this button redirects to ZarinPal with the amount and
                callback, then verifies via <span className="font-mono2">/verification</span>.
              </p>
              {error && <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
              <div className="flex gap-2">
                <button
                  onClick={() => setStep(2)}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-5 py-3 font-mono2 text-[11px] tracking-widest uppercase text-muted-foreground hover:border-ink hover:text-ink disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> back
                </button>
                <button
                  onClick={() => void submit()}
                  disabled={busy}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gold px-6 py-3 font-display text-sm font-bold tracking-widest uppercase text-ink transition-colors hover:bg-gold-bright disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
                  pay {totalToman.toLocaleString("en-US")} Toman
                </button>
              </div>
            </div>
          )}
        </div>

        {/* right: summary */}
        <aside className="h-max rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-24">
          <p className="num-chip">✳ TOTALS</p>
          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Items subtotal</span><span className="font-mono2 text-ink">${subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Freight + customs + service</span><span className="font-mono2 text-muted-foreground">${(landed - subtotal).toFixed(2)}</span></div>
            <div className="flex justify-between border-t border-border pt-3">
              <span className="font-display font-bold tracking-widest uppercase text-ink">Landed</span>
              <span className="font-display text-xl font-bold text-gold">${landed.toFixed(2)}</span>
            </div>
            {usdIrr > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">At snapshot {Math.round(usdIrr).toLocaleString("en-US")} IRR</span>
                <span className="font-mono2 text-ink">{totalToman.toLocaleString("en-US")} T</span>
              </div>
            )}
          </div>
          <p className="mt-4 font-mono2 text-[9px] leading-4 tracking-widest uppercase text-muted-foreground/70">
            rate frozen at order creation — stored on the order row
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
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">
        {label} {required && <span className="text-gold">*</span>}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1.5 h-11 w-full rounded-xl border border-border bg-paper px-3.5 text-sm outline-none transition-colors focus:border-gold"
      />
    </label>
  );
}
