"use client";

// Track — order status by KRW- code with a 5-stage progress line.
import { useCallback, useEffect, useState } from "react";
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
  items: Array<{ title: string; qty: number; priceUsd: number | null }>;
  landedUsd: number;
  totalIrr: number;
  createdAt: string;
}

const STAGE_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "awaiting payment",
  PAID: "paid — rate frozen",
  PROCESSING: "consolidating at hub",
  SHIPPED: "in the air",
  DELIVERED: "delivered",
};

function TrackInner() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [data, setData] = useState<TrackData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (c: string) => {
    if (!c.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(c.trim())}`);
      const json = await r.json();
      if (!r.ok) throw new Error(json.error ?? "not found");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "lookup failed");
      setData(null);
    } finally {
      setBusy(false);
    }
  }, [busy]);

  useEffect(() => {
    const c = params.get("code");
    if (c) void lookup(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="num-chip">✳ TRACK / رهگیری</p>
      <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">Where is my parcel?</h1>

      <div className="mt-8 flex max-w-lg items-center overflow-hidden rounded-full border-2 border-ink bg-card">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void lookup(code)}
          placeholder="KRW-XXXXXX"
          aria-label="order code"
          className="h-12 w-full bg-transparent px-4 font-mono2 text-sm uppercase outline-none placeholder:text-muted-foreground/60"
        />
        <button
          onClick={() => void lookup(code)}
          disabled={busy}
          className="m-1 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-paper hover:bg-gold hover:text-ink disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <PackageSearch className="h-3.5 w-3.5" aria-hidden />}
          track
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/10 px-5 py-4 text-sm text-destructive">
          {error} — check the code (it starts with KRW-).
        </div>
      )}

      {data && (
        <div className="mt-10 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-2xl font-bold text-ink">{data.code}</span>
            <span className="rounded-lg bg-gold/15 px-2.5 py-1 font-mono2 text-[10px] tracking-widest text-ink">
              {data.status}
            </span>
            <span className="font-mono2 text-[10px] text-muted-foreground">
              {new Date(data.createdAt).toLocaleString("en-US")} · {data.city}
            </span>
            <span className="ml-auto font-display font-bold text-gold">${data.landedUsd.toFixed(2)}</span>
          </div>

          {/* progress line */}
          {data.cancelled ? (
            <p className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              This order was cancelled. Contact support with the code for details.
            </p>
          ) : (
            <div className="mt-8">
              <div className="relative flex justify-between">
                <div className="absolute top-3 right-4 left-4 h-px bg-border" />
                <div
                  className="absolute top-3 right-4 left-4 h-px bg-gold transition-all"
                  style={{ width: `calc(${(data.stage / (data.stages.length - 1)) * 100}% - ${8 - data.stage}px)` }}
                />
                {data.stages.map((s, i) => (
                  <div key={s} className="relative z-10 flex flex-col items-center">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 font-mono2 text-[9px] ${
                        i <= data.stage ? "border-gold bg-gold text-ink" : "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className={`mt-2 text-center font-mono2 text-[9px] tracking-widest uppercase ${i <= data.stage ? "text-ink" : "text-muted-foreground/70"}`}>
                      {STAGE_LABELS[s] ?? s}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* items */}
          <div className="mt-8 space-y-2">
            <p className="num-chip">✳ CONTENTS</p>
            {data.items.map((it, i) => (
              <div key={i} className="flex items-baseline justify-between border-b border-border py-2 text-sm">
                <span className="text-ink">{it.title.slice(0, 70)} × {it.qty}</span>
                <span className="font-mono2 text-muted-foreground">
                  {it.priceUsd !== null ? `$${(it.priceUsd * it.qty).toFixed(2)}` : "—"}
                </span>
              </div>
            ))}
            <div className="flex items-baseline justify-between pt-3">
              <span className="font-display font-bold tracking-widest uppercase text-ink">landed total</span>
              <span dir="ltr" className="font-mono2 text-sm text-ink">
                ${data.landedUsd.toFixed(2)} · ≈ {Math.round(data.totalIrr / 10).toLocaleString("en-US")} Toman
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
    <Suspense fallback={<div className="py-24 text-center font-mono2 text-xs text-muted-foreground">LOADING…</div>}>
      <TrackInner />
    </Suspense>
  );
}
