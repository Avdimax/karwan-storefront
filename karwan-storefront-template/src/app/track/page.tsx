"use client";

// Track — order status by KRW- code + email with a 7-stage progress line + event timeline.
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CreditCard, Loader2, PackageSearch } from "lucide-react";

interface TimelineEntry {
  status: string;
  label: string;
  description: string;
  note: string | null;
  at: string;
}

interface TrackData {
  code: string;
  status: string;
  statusLabel: string;
  statusDescription: string;
  stage: number;
  stages: Array<{ status: string; label: string }>;
  cancelled: boolean;
  refunded: boolean;
  timeline: TimelineEntry[];
  shipping: { carrier: string | null; trackingNumber: string | null } | null;
  receiver: string;
  city: string;
  items: Array<{ title: string; titleFa: string | null; qty: number }>;
  landedUsd: number;
  totalIrr: number;
  createdAt: string;
  paymentsAvailable?: boolean;
  payment?: { refId: string | null } | null;
}

const dateTimeFa = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" });

function TrackInner() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [email, setEmail] = useState("");
  const [data, setData] = useState<TrackData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // signed-in customers do not need the email for their own orders (the server checks ownership)
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { customer: unknown } | null) => setSignedIn(!!d?.customer))
      .catch(() => {});
  }, []);

  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const payNow = async () => {
    if (!data || payBusy) return;
    setPayBusy(true);
    setPayError(null);
    try {
      const r = await fetch("/api/payments/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: data.code, ...(email.trim() ? { email: email.trim() } : {}) }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok || !json.url) throw new Error(json.error ?? "شروع پرداخت ممکن نشد.");
      window.location.assign(json.url);
    } catch (e) {
      setPayError(e instanceof Error ? e.message : "شروع پرداخت ممکن نشد.");
      setPayBusy(false);
    }
  };

  const lookup = async () => {
    if (!code.trim() || busy) return;
    if (!email.trim() && !signedIn) return;
    if (email.trim() && !email.includes("@")) return;
    setBusy(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ code: code.trim(), ...(email.trim() ? { email: email.trim() } : {}) });
      const r = await fetch(`/api/orders?${qs.toString()}`);
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json.error ?? "سفارش پیدا نشد.");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "سفارش پیدا نشد.");
      setData(null);
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    "h-12 w-full rounded-xl border border-border bg-card px-4 text-left text-sm outline-none focus:border-saffron";

  return (
    <div dir="rtl" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">رهگیری سفارش</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {signedIn
          ? "کد سفارش را وارد کنید؛ برای سفارش‌های حساب خودتان نیازی به ایمیل نیست."
          : "کد سفارش و ایمیل ثبت‌شده هنگام خرید را وارد کنید."}
      </p>

      <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input
          dir="ltr"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void lookup()}
          placeholder="KRW-XXXXXX"
          aria-label="کد سفارش"
          className={`${inputCls} uppercase`}
        />
        <input
          dir="ltr"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void lookup()}
          placeholder={signedIn ? "اختیاری (وارد شده‌اید)" : "you@email.com"}
          aria-label="ایمیل ثبت‌شده در سفارش"
          className={inputCls}
        />
        <button
          onClick={() => void lookup()}
          disabled={busy}
          className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-saffron px-6 text-sm font-bold text-ink hover:opacity-90 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <PackageSearch className="h-4 w-4" aria-hidden />}
          رهگیری
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-destructive/40 bg-destructive/10 px-5 py-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {data && (
        <div className="mt-10 rounded-xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center gap-3">
            <span dir="ltr" className="text-2xl font-bold text-ink">{data.code}</span>
            <span className="rounded-full bg-saffron/15 px-3 py-1 text-xs text-ink">
              {data.statusLabel}
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(data.createdAt).toLocaleDateString("fa-IR")} · {data.receiver} · {data.city}
            </span>
          </div>

          <p className="mt-4 text-sm text-ink">{data.statusDescription}</p>

          {data.paymentsAvailable && (
            <div className="mt-4">
              <button
                onClick={() => void payNow()}
                disabled={payBusy}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-saffron px-6 text-sm font-bold text-ink hover:opacity-90 disabled:opacity-50"
              >
                {payBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CreditCard className="h-4 w-4" aria-hidden />}
                پرداخت با زرین‌پال
              </button>
              {payError && <p className="mt-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{payError}</p>}
            </div>
          )}
          {data.payment?.refId && (
            <p className="mt-4 text-sm text-muted-foreground">
              شماره پیگیری زرین‌پال:{" "}
              <span dir="ltr" data-testid="track-ref-id" className="select-all font-semibold text-ink">{data.payment.refId}</span>
            </p>
          )}

          {data.cancelled || data.refunded ? (
            <p className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {data.cancelled
                ? "این سفارش لغو شده است. برای اطلاعات بیشتر با پشتیبانی و با ذکر کد سفارش تماس بگیرید."
                : "مبلغ این سفارش بازگردانده شده است. برای اطلاعات بیشتر با پشتیبانی و با ذکر کد سفارش تماس بگیرید."}
            </p>
          ) : (
            <ol className="mt-8 grid grid-cols-4 gap-x-1 gap-y-4 sm:grid-cols-7">
              {data.stages.map((s, i) => (
                <li key={s.status} className="flex flex-col items-center text-center">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs ${
                      i <= data.stage ? "border-saffron bg-saffron text-ink" : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    {(i + 1).toLocaleString("fa-IR")}
                  </span>
                  <span className={`mt-2 text-[11px] leading-4 ${i <= data.stage ? "text-ink" : "text-muted-foreground/70"}`}>
                    {s.label}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {data.shipping && (
            <div className="mt-6 rounded-xl border border-border bg-paper px-4 py-3 text-sm">
              <p className="font-bold text-ink">اطلاعات ارسال</p>
              {data.shipping.carrier && (
                <p className="mt-1 text-muted-foreground">
                  شرکت حمل: <span dir="ltr" className="text-ink">{data.shipping.carrier}</span>
                </p>
              )}
              {data.shipping.trackingNumber && (
                <p className="mt-1 text-muted-foreground">
                  کد رهگیری: <span dir="ltr" className="select-all font-mono text-ink">{data.shipping.trackingNumber}</span>
                </p>
              )}
            </div>
          )}

          <div className="mt-8">
            <p className="mb-3 text-sm font-bold text-ink">تاریخچه سفارش</p>
            <ol className="space-y-4 border-r-2 border-border pr-4">
              {[...data.timeline].reverse().map((t, i) => (
                <li key={i} className="relative text-sm">
                  <span
                    className={`absolute -right-[1.35rem] top-1.5 h-2.5 w-2.5 rounded-full ${i === 0 ? "bg-saffron" : "bg-border"}`}
                    aria-hidden
                  />
                  <p className="font-bold text-ink">{t.label}</p>
                  <p className="text-xs text-muted-foreground">{dateTimeFa.format(new Date(t.at))}</p>
                  <p className="mt-1 text-muted-foreground">{t.description}</p>
                  {t.note && <p className="mt-1 rounded-lg bg-turquoise/10 px-3 py-2 text-ink">{t.note}</p>}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 space-y-2">
            <p className="text-sm font-bold text-ink">محتویات سفارش</p>
            {data.items.map((it, i) => (
              <div key={i} className="flex items-baseline justify-between border-b border-border py-2 text-sm">
                <span dir="auto" className="text-ink">
                  {(it.titleFa ?? it.title).slice(0, 70)} × {it.qty.toLocaleString("fa-IR")}
                </span>
              </div>
            ))}
            <div className="flex items-baseline justify-between pt-3">
              <span className="font-bold text-ink">مبلغ کل</span>
              <span className="text-base font-bold text-ink">
                {Math.round(data.totalIrr / 10).toLocaleString("fa-IR")}{" "}
                <span className="text-xs font-normal text-muted-foreground">تومان</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-muted-foreground">در حال بارگذاری…</div>}>
      <TrackInner />
    </Suspense>
  );
}
