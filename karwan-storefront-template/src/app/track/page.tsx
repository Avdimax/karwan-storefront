"use client";

// Track — order status by KRW- code + email with a 5-stage progress line.
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Loader2, PackageSearch } from "lucide-react";

interface TrackData {
  code: string;
  status: string;
  stage: number;
  stages: string[];
  cancelled: boolean;
  receiver: string;
  city: string;
  items: Array<{ title: string; titleFa: string | null; qty: number }>;
  landedUsd: number;
  totalIrr: number;
  createdAt: string;
}

const STATUS_FA: Record<string, string> = {
  PENDING_PAYMENT: "در انتظار پرداخت",
  PAID: "پرداخت شد",
  PROCESSING: "در حال پردازش",
  SHIPPED: "ارسال شد",
  DELIVERED: "تحویل داده شد",
  CANCELLED: "لغو شده",
};

function TrackInner() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [email, setEmail] = useState("");
  const [data, setData] = useState<TrackData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = async () => {
    if (!code.trim() || !email.includes("@") || busy) return;
    setBusy(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ code: code.trim(), email: email.trim() });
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
      <p className="mt-2 text-sm text-muted-foreground">کد سفارش و ایمیل ثبت‌شده هنگام خرید را وارد کنید.</p>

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
          placeholder="you@email.com"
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
              {STATUS_FA[data.status] ?? data.status}
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(data.createdAt).toLocaleDateString("fa-IR")} · {data.receiver} · {data.city}
            </span>
          </div>

          {data.cancelled ? (
            <p className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              این سفارش لغو شده است. برای اطلاعات بیشتر با پشتیبانی و با ذکر کد سفارش تماس بگیرید.
            </p>
          ) : (
            <ol className="mt-8 grid grid-cols-5 gap-1">
              {data.stages.map((s, i) => (
                <li key={s} className="flex flex-col items-center text-center">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs ${
                      i <= data.stage ? "border-saffron bg-saffron text-ink" : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    {(i + 1).toLocaleString("fa-IR")}
                  </span>
                  <span className={`mt-2 text-[11px] leading-4 ${i <= data.stage ? "text-ink" : "text-muted-foreground/70"}`}>
                    {STATUS_FA[s] ?? s}
                  </span>
                </li>
              ))}
            </ol>
          )}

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
