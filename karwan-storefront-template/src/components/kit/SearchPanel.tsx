"use client";

// Hero smart-search & URL importer bar — Persian-first, IME-safe, 1-tap clipboard paste.
import { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ClipboardPaste,
  Languages,
  Link2,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import {
  detectUrlStore,
  STORE_META,
  URL_RE,
  type StoreId,
} from "@/components/storefront/shared";
import { isPersian } from "@/lib/catalog/lexicon";

const POPULAR_CHIPS = [
  "ایرپاد پرو ۲",
  "کفش نایک رانینگ",
  "کارت گرافیک RTX",
  "ساعت هوشمند سامسونگ",
  "پاوربانک انکر",
] as const;

const STORE_IDS: StoreId[] = ["amazon", "ebay", "aliexpress"];

export function SearchPanel({
  compact = false,
  align = "center",
}: {
  compact?: boolean;
  align?: "center" | "responsive";
}) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [emptyCue, setEmptyCue] = useState(false);
  const [pasteHint, setPasteHint] = useState<string | null>(null);
  const [stores, setStores] = useState<Record<StoreId, boolean>>({
    amazon: true,
    ebay: true,
    aliexpress: true,
  });

  const inputId = useId();
  const cueId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const urlStore = useMemo(() => detectUrlStore(query), [query]);
  const isAlibabaUrl = useMemo(
    () => URL_RE.test(query.trim()) && query.toLowerCase().includes("alibaba."),
    [query]
  );
  const isFa = useMemo(() => query.trim().length > 1 && isPersian(query), [query]);
  const isUrl = useMemo(() => URL_RE.test(query.trim()), [query]);

  const navigateSearch = (override?: string) => {
    const q = (override ?? query).trim();
    if (!q) {
      setEmptyCue(true);
      inputRef.current?.focus();
      return;
    }
    setEmptyCue(false);
    setBusy(true);
    const selected = STORE_IDS.filter((s) => stores[s]);
    const params = new URLSearchParams({ q });
    if (selected.length > 0 && selected.length < STORE_IDS.length) {
      params.set("stores", selected.join(","));
    }
    router.push(`/search?${params.toString()}`);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigateSearch();
  };

  const handlePasteLink = async () => {
    setPasteHint(null);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.readText) {
        const text = (await navigator.clipboard.readText()).trim();
        if (text) {
          setQuery(text);
          setEmptyCue(false);
          setPasteHint("لینک چسبانده شد — آماده جست‌وجو");
          inputRef.current?.focus();
          return;
        }
      }
    } catch {
      // Clipboard permission unavailable; fall back to focusing the input.
    }
    inputRef.current?.focus();
    setPasteHint("لینک محصول را اینجا بچسبانید (Ctrl+V / Paste)");
  };

  const toggleStore = (id: StoreId) => {
    setStores((prev) => {
      const activeCount = STORE_IDS.filter((s) => prev[s]).length;
      if (prev[id] && activeCount <= 1) return prev;
      return { ...prev, [id]: !prev[id] };
    });
  };

  const resolvedUrlLabel = isAlibabaUrl
    ? "علی‌بابا (Alibaba)"
    : urlStore && urlStore !== "external"
      ? STORE_META[urlStore].fa
      : "فروشگاه بین‌المللی";

  const alignCenter = align === "center";

  return (
    <search
      aria-label="جست‌وجوی هوشمند کالا در فروشگاه‌های جهانی"
      className={`w-full max-w-3xl ${alignCenter ? "mx-auto" : "mx-auto lg:mx-0"}`}
    >
      <form
        action="/search"
        method="GET"
        onSubmit={handleSubmit}
        dir="rtl"
        className="w-full"
      >
        <label htmlFor={inputId} className="sr-only">
          نام کالا به فارسی یا انگلیسی یا لینک محصول
        </label>

        {/* Main search & URL bar */}
        <div
          className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-card transition-all sm:flex-row sm:items-center ${
            emptyCue
              ? "border-gold ring-4 ring-gold/20 shadow-[0_18px_50px_-18px_rgba(201,162,75,0.45)]"
              : "border-ink/90 shadow-[0_18px_50px_-20px_rgba(10,10,11,0.35)] focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/25"
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5 px-3.5 sm:px-4">
            <Search className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
            <input
              ref={inputRef}
              id={inputId}
              name="q"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (emptyCue && e.target.value.trim()) setEmptyCue(false);
                if (pasteHint) setPasteHint(null);
              }}
              dir="auto"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby={emptyCue || pasteHint ? cueId : undefined}
              placeholder="نام کالا یا لینک آمازون، ایبی، علی‌اکسپرس…"
              className="font-fa min-h-12 h-14 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted-foreground/75 sm:h-15"
            />

            {/* 1-tap Paste Link button inside bar */}
            <button
              type="button"
              onClick={() => void handlePasteLink()}
              aria-label="چسباندن لینک محصول از کلیپ‌بورد"
              className="font-fa inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-paper-soft px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:border-gold hover:bg-gold/15 focus-visible:outline-2 focus-visible:outline-gold sm:px-3"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              <span className="sm:hidden">لینک</span>
              <span className="hidden sm:inline">چسباندن لینک</span>
            </button>
          </div>

          {/* Crisp Obsidian/Gold submit button — never washed-out grey */}
          <button
            type="submit"
            disabled={busy}
            className="font-fa m-2 inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-gold/40 bg-ink px-6 py-3 text-sm font-bold text-paper shadow-sm transition-all hover:bg-gold hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:scale-[0.99] disabled:opacity-75 sm:m-2.5 sm:px-7"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
            ) : (
              <ArrowLeft className="h-4 w-4 text-gold-bright transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            )}
            <span>جست‌وجو</span>
          </button>
        </div>

        {/* Validation / paste feedback live region */}
        <div
          id={cueId}
          role="status"
          aria-live="polite"
          className={`mt-2 min-h-5 ${alignCenter ? "text-center" : "text-center lg:text-start"}`}
        >
          {emptyCue && (
            <p className="font-fa inline-flex items-center gap-1.5 text-xs font-medium text-gold">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              نام کالا یا لینک محصول را وارد کنید تا در فروشگاه‌های جهانی جست‌وجو شود.
            </p>
          )}
          {!emptyCue && pasteHint && (
            <p className="font-fa inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Check className="h-3.5 w-3.5 text-live" aria-hidden="true" />
              {pasteHint}
            </p>
          )}
        </div>

        {/* Live Persian/URL detection pills + Store-scope toggle pills */}
        <div
          className={`mt-2 flex flex-wrap items-center gap-2 ${
            alignCenter ? "justify-center" : "justify-center lg:justify-start"
          }`}
        >
          {isFa && (
            <span className="font-fa inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-paper shadow-xs">
              <Languages className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
              تشخیص فارسی → ترجمه هوشمند به انگلیسی
            </span>
          )}
          {isUrl && (
            <span className="font-fa inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-gold-bright shadow-xs">
              <Link2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              لینک مستقیم محصول شناسایی شد · {resolvedUrlLabel}
            </span>
          )}

          {/* Store-scope toggles */}
          <div
            role="group"
            aria-label="فیلتر فروشگاه‌های جست‌وجو"
            className="inline-flex flex-wrap items-center justify-center gap-1.5"
          >
            {STORE_IDS.map((id) => {
              const active = stores[id];
              const meta = STORE_META[id];
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleStore(id)}
                  className={`font-fa inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-gold ${
                    active
                      ? "border-ink/80 bg-ink text-paper shadow-xs"
                      : "border-border bg-card text-muted-foreground hover:border-ink/40 hover:text-ink"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${active ? meta.dot : "bg-muted-foreground/40"}`}
                    aria-hidden="true"
                  />
                  <span>{meta.fa}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Popular search chips */}
        {!compact && (
          <div
            className={`mt-3.5 flex flex-wrap items-center gap-2 ${
              alignCenter ? "justify-center" : "justify-center lg:justify-start"
            }`}
          >
            <span className="font-fa text-xs font-medium text-muted-foreground">
              جست‌وجوهای محبوب:
            </span>
            {POPULAR_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setQuery(chip);
                  navigateSearch(chip);
                }}
                className="font-fa inline-flex min-h-9 items-center rounded-full border border-border bg-card px-3.5 py-1 text-xs text-ink/85 transition-colors hover:border-gold hover:bg-gold/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-gold"
              >
                {chip}
              </button>
            ))}
          </div>
        )}
      </form>
    </search>
  );
}
