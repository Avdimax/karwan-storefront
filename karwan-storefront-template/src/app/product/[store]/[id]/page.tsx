// Dynamic PDP — source offer → bilingual card with landed-cost transparency.
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Compass,
  ExternalLink,
  Info,
  Package,
  Plane,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { getProduct, getRelated, ensureDescriptionFa } from "@/lib/pdp";
import { getFxQuote } from "@/lib/catalog/fx";
import {
  CORE_HUB_SUGGESTIONS,
  STORE_META,
  type StoreId,
} from "@/components/storefront/shared";
import { landedCost } from "@/lib/landed";
import { fmtToman } from "@/components/storefront/shared";
import { LandedTable } from "@/components/kit/LandedTable";
import { AddToCart } from "@/components/kit/AddToCart";
import { Stars } from "@/components/kit/Stars";
import { ProductCard } from "@/components/kit/ProductCard";
import { Reveal } from "@/components/kit/Reveal";

export const dynamic = "force-dynamic";

const STORE_IDS: StoreId[] = ["amazon", "ebay", "aliexpress"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ store: string; id: string }>;
}) {
  const { store, id } = await params;
  if (!STORE_IDS.includes(store as StoreId)) return { title: "Product" };
  const p = await getProduct(store as StoreId, decodeURIComponent(id));
  if (!p) return { title: "Product not found" };
  return {
    title: p.title.slice(0, 80),
    description: `Import ${p.title.slice(0, 100)} from ${STORE_META[p.store].label} via KARWAN — dual USD/IRR pricing and full landed-cost breakdown.`,
  };
}

export default async function Pdp({
  params,
}: {
  params: Promise<{ store: string; id: string }>;
}) {
  const { store, id } = await params;
  if (!STORE_IDS.includes(store as StoreId)) notFound();
  const product = await getProduct(store as StoreId, decodeURIComponent(id));
  if (!product) notFound();

  const policy = product.policyDecision;
  if (policy.action === "HARD_EXCLUDE" || policy.action === "SOFT_EXCLUDE") {
    const isHard = policy.action === "HARD_EXCLUDE";
    const hubs = policy.suggestedHubs ?? CORE_HUB_SUGGESTIONS;
    return (
      <div dir="rtl" className="font-fa min-h-[70vh] bg-paper py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3.5">
              <span
                className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  isHard
                    ? "border border-gold/40 bg-ink text-gold-bright"
                    : "border border-border bg-paper-soft text-ink"
                }`}
              >
                {isHard ? (
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Compass className="h-6 w-6 text-gold" aria-hidden="true" />
                )}
              </span>
              <div>
                <p className="text-xs font-semibold text-gold">
                  {isHard ? "محدودیت قانونی و گمرکی" : "خارج از حوزه ارسال هوایی"}
                </p>
                <h1 className="mt-1 text-xl font-extrabold text-ink sm:text-2xl">
                  {policy.titleFa ?? "این کالا قابل سفارش در کاروان نیست"}
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              {policy.messageFa}
            </p>

            <div className="mt-6 border-t border-border pt-5">
              <p className="mb-3 text-xs font-bold text-ink">
                پیشنهادهای تخصصی و قابل ارسال کاروان:
              </p>
              <div className="flex flex-wrap gap-2">
                {hubs.map((hub) => (
                  <Link
                    key={hub.href}
                    href={hub.href}
                    className="inline-flex min-h-10 items-center rounded-full border border-border bg-paper-soft px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold hover:bg-gold/15"
                  >
                    {hub.labelFa}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ink px-6 py-2.5 text-xs font-bold text-paper transition-colors hover:bg-gold hover:text-ink"
              >
                بازگشت به فروشگاه
              </Link>
              <Link
                href="/collections"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-gold"
              >
                مشاهده دسته‌بندی‌ها
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const [fx, descriptionFa, related] = await Promise.all([
    getFxQuote(),
    ensureDescriptionFa(product),
    getRelated(product.store, product.externalId, product.category, 4),
  ]);

  // translated title — serve from TranslationCache if the engine already saw it
  let titleFa = product.titleFa;
  if (!titleFa) {
    const { translateTitles } = await import("@/lib/catalog/translate");
    const t = await translateTitles([product.title]);
    titleFa = t.map.get(product.title) ?? null;
  }

  const meta = STORE_META[product.store];
  const irr = product.priceUsd !== null ? product.priceUsd * fx.usdIrr : null;
  const landed = product.priceUsd !== null ? landedCost(product.priceUsd) : null;

  let specs: Array<{ k: string; v: string }> = product.specs;
  if (specs.length === 0) {
    specs = [
      { k: "Source store", v: meta.label },
      { k: "Store ID", v: product.externalId },
      ...(product.rating !== null ? [{ k: "Source rating", v: `${product.rating.toFixed(1)} / 5` }] : []),
      ...(product.reviews !== null ? [{ k: "Reviews", v: product.reviews.toLocaleString("en-US") }] : []),
      ...(product.soldCount ? [{ k: "Sold", v: product.soldCount }] : []),
      ...(product.category ? [{ k: "Category", v: product.category }] : []),
      { k: "First seen", v: new Date(product.lastSeenAt).toLocaleDateString("en-US") },
    ];
  }

  return (
    <div className="min-h-[70vh]">
      {/* breadcrumb */}
      <div className="border-b border-border bg-paper-soft/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground sm:px-6">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-ink">
            <ArrowLeft className="h-3 w-3" aria-hidden /> home
          </Link>
          <span className="text-border">/</span>
          <Link href="/stores" className="hover:text-ink">stores</Link>
          <span className="text-border">/</span>
          <span className="inline-flex items-center gap-1.5 text-ink">
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden /> {meta.label}
          </span>
          <span className="text-border">/</span>
          <span className="text-gold">{product.externalId.slice(0, 14)}</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          {/* ============ gallery ============ */}
          <Reveal>
            <div className="img-zoom overflow-hidden rounded-2xl border border-border bg-card">
              <div className="aspect-square bg-paper-soft">
                <img src={product.image} alt={product.title} className="h-full w-full object-cover" />
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {[
                { icon: <Plane className="h-4 w-4" aria-hidden />, t: "Air freight", d: "7–12 days door-to-door" },
                { icon: <ShieldCheck className="h-4 w-4" aria-hidden />, t: "Rate frozen", d: "at checkout" },
                { icon: <Package className="h-4 w-4" aria-hidden />, t: "Consolidated", d: "offshore hub (DE)" },
              ].map((f) => (
                <div key={f.t} className="rounded-xl border border-border bg-card p-3 text-center">
                  <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-ink text-gold">
                    {f.icon}
                  </span>
                  <p className="mt-2 text-xs font-semibold text-ink">{f.t}</p>
                  <p className="text-[10px] leading-3 text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </Reveal>

          {/* ============ info column ============ */}
          <Reveal delay={80}>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden />
                {meta.label} <span className="font-fa text-muted-foreground">{meta.fa}</span>
              </span>
              {product.category && (
                <span className="rounded-lg bg-paper-soft px-2.5 py-1 font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">
                  {product.category}
                </span>
              )}
              <span className="rounded-lg bg-paper-soft px-2.5 py-1 font-mono2 text-[10px] tracking-widest text-muted-foreground">
                SEEN ×{product.seenCount}
              </span>
            </div>

            <h1 className="font-display mt-4 text-2xl leading-tight font-bold text-ink sm:text-3xl">
              {product.title}
            </h1>
            {titleFa && (
              <p dir="rtl" className="font-fa mt-2 text-lg leading-relaxed text-ink/80">
                {titleFa}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <Stars rating={product.rating} reviews={product.reviews} className="text-sm" />
              {product.soldCount && (
                <span className="text-xs text-muted-foreground">{product.soldCount}</span>
              )}
              <a
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-gold hover:underline"
              >
                view on {meta.label} <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            </div>

            {/* dual price */}
            <div className="mt-6 flex items-end justify-between rounded-2xl border border-border bg-card px-6 py-5">
              <div>
                <p className="num-chip">SOURCE PRICE</p>
                <p className="font-display mt-1 text-4xl font-bold text-ink">
                  {product.priceUsd !== null ? `$${product.priceUsd.toFixed(2)}` : "—"}
                </p>
                <p dir="ltr" className="mt-1 font-mono2 text-sm text-muted-foreground">
                  {irr !== null
                    ? `≈ ${fmtToman(irr)} Toman · ${Math.round(irr).toLocaleString("en-US")} IRR`
                    : "price unavailable at source"}
                </p>
              </div>
              {landed && (
                <div className="text-right">
                  <p className="num-chip">LANDED ESTIMATE</p>
                  <p className="font-display mt-1 text-3xl font-bold text-gold">
                    ${landed.total.toFixed(2)}
                  </p>
                  <p dir="ltr" className="mt-1 font-mono2 text-xs text-muted-foreground">
                    ≈ {fmtToman(landed.total * fx.usdIrr)} Toman
                  </p>
                </div>
              )}
            </div>

            {/* Tier 2 compliance notice */}
            {policy.action === "ALLOW_WITH_NOTICE" && policy.noticeFa && (
              <div
                dir="rtl"
                role="note"
                className="font-fa mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs leading-6 text-amber-900 dark:text-amber-200"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{policy.noticeFa}</span>
              </div>
            )}

            {/* CTA */}
            <div className="mt-4">
              <AddToCart
                store={product.store}
                externalId={product.externalId}
                title={product.title}
                titleFa={titleFa}
                image={product.image}
                url={product.url}
                priceUsd={product.priceUsd}
              />
            </div>
            <p dir="rtl" className="font-fa mt-2 text-center text-xs text-muted-foreground">
              پرداخت با زرین‌پال به تومان — نرخ هنگام تسویه ثبت می‌شود
            </p>

            {/* description */}
            <div className="mt-8">
              <p className="num-chip">✳ DESCRIPTION / توضیحات</p>
              <p dir="rtl" className="font-fa mt-3 leading-8 text-ink/85">
                {descriptionFa}
              </p>
            </div>

            {/* specs */}
            <div className="mt-8">
              <p className="num-chip">✳ SPECS / مشخصات</p>
              <dl className="mt-3 overflow-hidden rounded-2xl border border-border bg-card">
                {specs.map((s, i) => (
                  <div
                    key={s.k}
                    className={`flex items-baseline justify-between px-5 py-3 ${i !== specs.length - 1 ? "border-b border-border" : ""}`}
                  >
                    <dt className="text-sm text-muted-foreground">{s.k}</dt>
                    <dd className="font-mono2 text-sm text-ink">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </div>

        {/* ============ landed table (dark) ============ */}
        {landed && (
          <Reveal>
            <div className="mt-14 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <div className="rounded-2xl border border-line-dark bg-ink p-8">
                <p className="num-chip">✳ WHAT YOU PAY AT THE DOOR</p>
                <h2 className="font-display-caps mt-2 text-3xl font-bold text-paper">
                  Landed cost,<br />
                  <span className="text-gold-grad">line by line.</span>
                </h2>
                <p dir="rtl" className="font-fa mt-3 text-sm leading-7 text-paper/60">
                  جدول زیر دقیقاً همان چیزی است که پرداخت می‌کنید — بدون هزینه پنهان.
                </p>
                <Link
                  href="/journal/landed-price-explained"
                  className="mt-5 inline-flex items-center gap-1.5 font-mono2 text-[10px] tracking-widest uppercase text-gold-bright hover:underline"
                >
                  how the math works →
                </Link>
              </div>
              <div className="rounded-2xl border border-line-dark bg-ink-soft p-6">
                <LandedTable priceUsd={product.priceUsd ?? 0} usdIrr={fx.usdIrr} dark />
              </div>
            </div>
          </Reveal>
        )}

        {/* ============ related ============ */}
        {related.length > 0 && (
          <div className="mt-16">
            <Reveal>
              <p className="num-chip">✳ MORE FROM {meta.label.toUpperCase()}</p>
              <h2 className="font-display-caps mt-1 mb-6 text-2xl font-bold text-ink">
                Related in the cache
              </h2>
            </Reveal>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {related.map((r, i) => (
                <ProductCard
                  key={r.externalId}
                  index={i}
                  usdIrr={fx.usdIrr}
                  item={{
                    store: r.store,
                    externalId: r.externalId,
                    title: r.title,
                    titleFa: r.titleFa,
                    image: r.image,
                    url: r.url,
                    priceUsd: r.priceUsd,
                    rating: r.rating,
                    reviews: r.reviews,
                    soldCount: r.soldCount,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
