"use client";

// Fetches the server-authoritative quote for the current cart lines.
// Client-side estimates are only a loading fallback; these numbers are what get charged.
import { useEffect, useMemo, useState } from "react";
import type { Quote } from "@/lib/quote";
import type { CartItem } from "@/lib/cart-store";

interface Result {
  key: string;
  quote: Quote | null;
  error: string | null;
}

export const faNum = (n: number) => Math.round(n).toLocaleString("fa-IR");

export function useQuote(items: CartItem[]) {
  const lines = useMemo(
    () => items.map((i) => ({ store: i.store, externalId: i.externalId, qty: i.qty })),
    [items]
  );
  const key = useMemo(() => JSON.stringify(lines), [lines]);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (lines.length === 0) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
        signal: ctrl.signal,
      })
        .then(async (r) => {
          const j = (await r.json().catch(() => null)) as (Quote & { error?: string }) | null;
          if (!r.ok || !j || j.error) {
            setResult({ key, quote: null, error: j?.error ?? "محاسبه قیمت ممکن نشد." });
          } else {
            setResult({ key, quote: j, error: null });
          }
        })
        .catch((e: unknown) => {
          if ((e as { name?: string })?.name === "AbortError") return;
          setResult({ key, quote: null, error: "ارتباط با سرور برقرار نشد." });
        });
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [key, lines]);

  const fresh = result && result.key === key ? result : null;
  return {
    quote: fresh?.quote ?? null,
    error: fresh?.error ?? null,
    loading: lines.length > 0 && !fresh,
  };
}
