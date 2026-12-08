"use client";

// KARWAN omnibox. Responds while typing (150 ms debounce, cache-only API):
//  • shows how the query was understood (Persian → English, price cap, brand)
//  • recognises pasted Amazon / AliExpress / eBay links before Enter
//  • suggests real, previously fetched products and matching categories
// Fully keyboard-operable (combobox + listbox pattern).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Languages, Link2, Search, Tag, X } from "lucide-react";
import { landedTotal } from "@/lib/landed";
import { STORE_META, fmtTomanFa, toPersianDigits, type StoreId } from "@/components/storefront/shared";
import { cn } from "@/lib/utils";

interface SuggestProduct {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  image: string;
  priceUsd: number;
}
interface SuggestResponse {
  usdIrr?: number;
  interpretation: {
    type: "KEYWORD" | "URL";
    language: "fa" | "en";
    normalized: string;
    priceCapUsd: number | null;
    brands: string[];
    category: string | null;
  } | null;
  blocked?: { titleFa: string | null; messageFa: string | null };
  products: SuggestProduct[];
  categories: { labelFa: string; href: string; parentFa: string }[];
  link: { store: StoreId | "external"; id: string | null; product: SuggestProduct | null } | null;
}

type Option = { key: string; href: string; render: React.ReactNode };

export interface SmartSearchProps {
  variant?: "header" | "stage";
  /** Stores the scope menu offers (eBay only when it is live). */
  stores: StoreId[];
  initialQuery?: string;
  autoFocus?: boolean;
  placeholder?: string;
}

const STORE_LABEL: Record<StoreId, string> = { amazon: "آمازون", ebay: "ایبی", aliexpress: "علی‌اکسپرس" };

export function SmartSearch({
  variant = "header",
  stores,
  initialQuery = "",
  autoFocus,
  placeholder = "نام کالا به فارسی یا انگلیسی، یا لینک آمازون و علی‌اکسپرس",
}: SmartSearchProps) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const [q, setQ] = useState(initialQuery);
  const [scope, setScope] = useState<StoreId | "all">("all");
  const [open, setOpen] = useState(false);
  const [fetched, setData] = useState<SuggestResponse | null>(null);
  // suggestions only apply to 2+ character input
  const data = q.trim().length >= 2 ? fetched : null;
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // debounced, abortable suggestion fetch
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return; // short input: `data` is derived as null below the threshold
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const r = await fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (r.ok) {
          setData((await r.json()) as SuggestResponse);
          setActive(-1);
        }
      } catch {
        /* aborted or offline — keep the last good suggestions */
      }
    }, 150);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [q]);

  // close on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const searchHref = (term: string) => {
    const params = new URLSearchParams({ q: term });
    if (scope !== "all") params.set("stores", scope);
    return `/search?${params.toString()}`;
  };

  const goHref = (term: string) => `/go?url=${encodeURIComponent(term)}`;

  const usdIrr = data?.usdIrr ?? 0;
  const options: Option[] = useMemo(() => {
    const term = q.trim();
    if (!term || !data || data.blocked) return [];
    const out: Option[] = [];
    const link = data.link;
    const openable = !!link && !link.product && link.id !== null && (link.store === "amazon" || link.store === "aliexpress");
    if (openable) {
      out.push({
        key: "link-open",
        href: goHref(term),
        render: (
          <span className="flex items-center gap-3">
            <Link2 className="h-4 w-4 shrink-0 text-turquoise" aria-hidden="true" />
            <span className="min-w-0 truncate font-bold">
              باز کردن این کالا <span className="font-normal text-muted-foreground">از {STORE_META[link.store as StoreId].fa}</span>
            </span>
          </span>
        ),
      });
    }
    if (link?.product) {
      out.push({
        key: "link-product",
        href: `/product/${link.product.store}/${encodeURIComponent(link.product.externalId)}`,
        render: <ProductRow p={link.product} usdIrr={usdIrr} hintFa="همین کالا از لینک شما" />,
      });
    }
    out.push({
      key: "search-all",
      href: searchHref(term),
      render: (
        <span className="flex items-center gap-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0 truncate">
            {link ? "قیمت‌گیری از این لینک" : "جست‌وجو برای"}{" "}
            {!link && <strong className="font-bold">«{term}»</strong>}{" "}
            <span className="text-muted-foreground">
              {scope === "all" ? `در ${stores.map((s) => STORE_LABEL[s]).join("، ")}` : `فقط در ${STORE_LABEL[scope]}`}
            </span>
          </span>
        </span>
      ),
    });
    if (!link) {
      for (const p of data.products) {
        out.push({
          key: `p-${p.store}-${p.externalId}`,
          href: `/product/${p.store}/${encodeURIComponent(p.externalId)}`,
          render: <ProductRow p={p} usdIrr={usdIrr} />,
        });
      }
      for (const c of data.categories) {
        out.push({
          key: `c-${c.href}`,
          href: c.href,
          render: (
            <span className="flex items-center gap-3">
              <Tag className="h-4 w-4 shrink-0 text-turquoise" aria-hidden="true" />
              <span className="truncate">
                {c.labelFa} <span className="text-muted-foreground">در {c.parentFa}</span>
              </span>
            </span>
          ),
        });
      }
    }
    return out;
  }, [data, q, scope, stores, usdIrr]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) {
      inputRef.current?.focus();
      return;
    }
    if (active >= 0 && options[active]) go(options[active].href);
    else if (/^https?:\/\/\S+$/i.test(term) && /(amazon\.|amzn\.|a\.co\/|aliexpress\.)/i.test(term)) go(goHref(term));
    else go(searchHref(term));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  };

  const interp = data?.interpretation;
  const showPanel = open && q.trim().length >= 2 && !!data;
  const stage = variant === "stage";

  return (
    <div ref={rootRef} className="relative w-full">
      <form
        role="search"
        onSubmit={onSubmit}
        className={cn(
          "flex w-full items-stretch overflow-hidden bg-white ring-saffron focus-within:ring-[3px]",
          stage ? "h-16 rounded-2xl shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)]" : "h-11 rounded-lg"
        )}
      >
        <label className="relative hidden shrink-0 sm:flex">
          <span className="sr-only">محدوده جست‌وجو</span>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as StoreId | "all")}
            className={cn(
              "h-full cursor-pointer appearance-none border-e border-border bg-paper-soft pe-8 ps-3 text-ink outline-none hover:bg-paper focus-visible:bg-paper",
              stage ? "text-sm font-semibold" : "text-xs"
            )}
          >
            <option value="all">همه فروشگاه‌ها</option>
            {stores.map((s) => (
              <option key={s} value={s}>
                {STORE_LABEL[s]}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute end-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </label>

        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-label="جست‌وجو در فروشگاه‌های جهانی"
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          value={q}
          placeholder={placeholder}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={cn(
            "min-w-0 flex-1 bg-transparent px-4 text-ink outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden",
            stage ? "text-base sm:text-lg" : "text-sm"
          )}
        />

        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setData(null);
              inputRef.current?.focus();
            }}
            aria-label="پاک کردن"
            className="flex w-9 shrink-0 items-center justify-center text-muted-foreground hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="submit"
          aria-label="جست‌وجو"
          className={cn(
            "flex shrink-0 items-center justify-center gap-2 bg-saffron font-bold text-ink transition-colors hover:bg-gold-bright focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink",
            stage ? "px-6 text-base sm:px-8" : "w-12"
          )}
        >
          <Search className={stage ? "h-5 w-5" : "h-5 w-5"} aria-hidden="true" />
          {stage && <span className="hidden sm:inline">جست‌وجو</span>}
        </button>
      </form>

      {showPanel && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-white text-ink shadow-[0_24px_48px_-20px_rgba(15,23,42,0.45)]">
          {/* what the engine understood */}
          {interp && (
            <div className="flex flex-wrap items-center gap-2 border-b border-border bg-paper/60 px-4 py-2.5 text-[12px]">
              {interp.type === "URL" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise/10 px-2.5 py-1 font-semibold text-turquoise">
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {data?.link && data.link.store !== "external"
                    ? `لینک ${STORE_META[data.link.store].fa} شناسایی شد${data.link.id ? "" : " (بدون شناسه کالا)"}`
                    : "لینک فروشگاه دیگر — از عنوان صفحه جست‌وجو می‌کنیم"}
                </span>
              ) : (
                interp.language === "fa" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise/10 px-2.5 py-1 text-turquoise">
                    <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>در فروشگاه‌ها جست‌وجو می‌شود:</span>
                    <span dir="ltr" className="font-sans font-semibold">{interp.normalized || "—"}</span>
                  </span>
                )
              )}
              {interp.priceCapUsd !== null && (
                <span className="rounded-full bg-saffron/15 px-2.5 py-1 font-semibold text-ink">
                  سقف قیمت: <span dir="ltr">${toPersianDigits(interp.priceCapUsd)}</span>
                </span>
              )}
              {interp.brands.slice(0, 2).map((b) => (
                <span key={b} dir="ltr" className="rounded-full bg-paper-soft px-2.5 py-1 font-sans capitalize text-ink/80">
                  {b}
                </span>
              ))}
            </div>
          )}

          {data?.blocked ? (
            <div className="px-4 py-4 text-sm">
              <p className="font-bold">{data.blocked.titleFa ?? "این کالا در کاروان عرضه نمی‌شود"}</p>
              {data.blocked.messageFa && <p className="mt-1 leading-6 text-muted-foreground">{data.blocked.messageFa}</p>}
            </div>
          ) : (
            <ul id={listId} role="listbox" aria-label="پیشنهادها" className="max-h-[60vh] overflow-y-auto py-1">
              {options.map((o, i) => (
                <li key={o.key} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}>
                  <Link
                    href={o.href}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActive(i)}
                    className={cn("block px-4 py-2.5 text-sm", i === active ? "bg-paper" : "hover:bg-paper/70")}
                  >
                    {o.render}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function ProductRow({ p, usdIrr, hintFa }: { p: SuggestProduct; usdIrr: number; hintFa?: string }) {
  const landed = landedTotal(p.priceUsd);
  const name = p.titleFa?.trim() || p.title;
  return (
    <span className="flex items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white">
        <img src={p.image} alt="" className="max-h-full max-w-full object-contain" />
      </span>
      <span className="min-w-0 flex-1">
        {hintFa && <span className="block text-[11px] font-semibold text-turquoise">{hintFa}</span>}
        <span dir={p.titleFa ? "rtl" : "ltr"} className="block truncate">
          {name}
        </span>
        <span className="block text-[12px] text-muted-foreground">
          {landed !== null && usdIrr > 0 ? fmtTomanFa(landed * usdIrr) : null} · {STORE_META[p.store].fa}
        </span>
      </span>
    </span>
  );
}
