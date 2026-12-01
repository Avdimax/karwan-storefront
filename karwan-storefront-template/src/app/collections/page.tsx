// Global Department & Collection Showcase — Persian-first editorial showcase.
import Link from "next/link";
import { ArrowLeft, Compass, Layers, Sparkles } from "lucide-react";
import { COLLECTIONS, DEPARTMENT_TREE } from "@/lib/site";
import { QUAD_DISCOVERY_ROW_1, QUAD_DISCOVERY_ROW_2 } from "@/lib/merchandising";
import { toPersianDigits } from "@/components/storefront/shared";
import { SectionHead } from "@/components/kit/SectionHead";
import { Reveal } from "@/components/kit/Reveal";
import { QuadCategoryGrid } from "@/components/kit/QuadCategoryGrid";

export const metadata = {
  title: "ویترین دسته‌بندی‌های جهانی کاروان | Collections",
  description:
    "دسترسی مستقیم به دپارتمان‌های تخصصی الکترونیک، کفش اورجینال، سخت‌افزار کامپیوتر و لوازم مدرن در فروشگاه‌های جهانی با قیمت تومانی.",
};

export default function CollectionsIndex() {
  return (
    <div dir="rtl" className="font-fa min-h-screen">
      {/* Aspirational Hero Banner */}
      <section className="border-b border-line-dark bg-grid-dark bg-glow-dark bg-ink">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-ink-soft px-3.5 py-1 text-xs font-medium text-gold-bright">
            <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>بخش‌های تخصصی خرید بین‌المللی</span>
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight text-paper sm:text-5xl">
            ویترین دسته‌بندی‌های جهانی{" "}
            <span className="text-gold-grad">کاروان</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-paper/70 sm:text-base">
            از گجت‌های دیجیتال و کارت‌های گرافیک نسل جدید تا کتونی‌های اورجینال و لوازم مدرن منزل؛ هر
            دپارتمان مستقیماً بهترین پیشنهادهای آمازون، ایبی، علی‌اکسپرس و علی‌بابا را با قیمت نهایی
            تومانی پیش روی شما می‌گذارد.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-paper/75">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line-dark bg-ink-soft px-3 py-1.5">
              <Layers className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {toPersianDigits(DEPARTMENT_TREE.length)} دپارتمان تخصصی
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line-dark bg-ink-soft px-3 py-1.5">
              <Compass className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {toPersianDigits(COLLECTIONS.length)} کلکسیون منتخب
            </span>
          </div>
        </div>
      </section>

      {/* Section 01 — Primary Visual Browse (32 Quad-Tile Discovery Entry Points) */}
      <section className="border-b border-border bg-paper py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead
            n="01"
            title="Visual Discovery"
            titleFa="دسته‌بندی‌های پربازدید جهانی"
            blurb="۳۲ مسیر سریع و تصویری برای دسترسی فوری به پرفروش‌ترین شاخه‌های دیجیتال، کتونی، قطعات کامپیوتر و خانه مدرن."
          />
          <QuadCategoryGrid
            cards={[...QUAD_DISCOVERY_ROW_1, ...QUAD_DISCOVERY_ROW_2]}
          />
        </div>
      </section>

      {/* Section 02 — Department Tree Showcase */}
      <section className="bg-paper-soft py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead
            n="02"
            title="Global Departments"
            titleFa="دپارتمان‌های تخصصی"
            blurb="زیرمجموعه‌ها و برندهای منتخب هر حوزه را مستقیم باز کنید و قیمت تمام‌شده درب منزل را ببینید."
          />

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENT_TREE.map((dept, i) => (
              <Reveal key={dept.slug} delay={(i % 3) * 60}>
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[0_14px_38px_-16px_rgba(10,10,11,0.28)]">
                  {/* Top accent bar */}
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="inline-block h-2 w-10 rounded-full"
                      style={{ backgroundColor: dept.accent }}
                      aria-hidden="true"
                    />
                    <span dir="ltr" className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">
                      {dept.titleEn}
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-bold text-ink">
                    <Link
                      href={dept.href}
                      className="hover:underline decoration-gold decoration-2 underline-offset-4"
                    >
                      {dept.titleFa}
                    </Link>
                  </h3>
                  <p className="mt-1.5 text-xs leading-6 text-muted-foreground">
                    {dept.taglineFa}
                  </p>

                  {/* Subcategory links */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {dept.subcategories.slice(0, 4).map((sub) => (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        className="inline-flex min-h-8 items-center rounded-lg border border-border bg-paper-soft px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-gold hover:bg-gold/10"
                      >
                        {sub.labelFa}
                      </Link>
                    ))}
                  </div>

                  {/* Featured brands */}
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                    <span className="text-[10px] text-muted-foreground">برندها:</span>
                    {dept.featuredBrands.slice(0, 4).map((brand) => (
                      <span
                        key={brand}
                        dir="ltr"
                        className="font-mono2 text-[10px] text-ink/75"
                      >
                        {brand}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto pt-4">
                    <Link
                      href={dept.href}
                      className="inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-gold transition-colors hover:text-ink"
                    >
                      <span>ورود به دپارتمان</span>
                      <ArrowLeft
                        className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 03 — Curated Collections Grid */}
      <section className="border-t border-border bg-paper py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead
            n="03"
            title="Curated Collections"
            titleFa="کلکسیون‌های محبوب خریداران"
            blurb="دسته‌بندی‌های آماده برای کشف سریع‌ترین و پرفروش‌ترین کالاهای جهانی."
          />

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {COLLECTIONS.map((c, i) => (
              <Reveal key={c.slug} delay={(i % 4) * 50}>
                <Link
                  href={`/collections/${c.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[0_10px_36px_-14px_rgba(10,10,11,0.3)]"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-paper-soft text-xl"
                      style={{ color: c.accent ?? "#c9a24b" }}
                      aria-hidden="true"
                    >
                      {c.glyph}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground"
                    >
                      {c.title}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-ink group-hover:text-gold transition-colors">
                    {c.titleFa}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                    {c.blurbFa ?? c.blurb}
                  </p>

                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-gold">
                    <span>مشاهده کالاها</span>
                    <ArrowLeft
                      className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
