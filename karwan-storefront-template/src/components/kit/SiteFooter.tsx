// Site footer — Persian-first luxury cross-border footer with trust pillars & giant KARWAN outline signature.
import Link from "next/link";
import { FileCheck2, PackageCheck, Plane, ShieldCheck } from "lucide-react";
import { COLLECTIONS, SITE } from "@/lib/site";

const TRUST_BADGES = [
  {
    icon: ShieldCheck,
    titleFa: "پرداخت امن تومانی زرین‌پال",
    subFa: "تسویه ریالی با قفل لحظه‌ای نرخ ارز",
  },
  {
    icon: PackageCheck,
    titleFa: "تضمین اصالت و سلامت فیزیکی",
    subFa: "کنترل کیفی و تطبیق کالا پیش از ارسال",
  },
  {
    icon: Plane,
    titleFa: "تجمیع مرسوله در هاب اروپا و امارات",
    subFa: "ارسال تجمیعی سریع از آلمان و دبی",
  },
  {
    icon: FileCheck2,
    titleFa: "ترخیص قانونی گمرکی",
    subFa: "محاسبه شفاف عوارض و تحویل درب منزل",
  },
];

const COL_SHOP = [
  { href: "/collections", labelFa: "همه دسته‌بندی‌ها", labelEn: "Collections" },
  { href: "/stores", labelFa: "فروشگاه‌های جهانی", labelEn: "World Stores" },
  { href: "/deals", labelFa: "تخفیف‌های برگزیده", labelEn: "Global Deals" },
  { href: "/search", labelFa: "جست‌وجوی هوشمند و لینک", labelEn: "Smart Search" },
];

const COL_SUPPORT = [
  { href: "/track", labelFa: "رهگیری لحظه‌ای مرسوله", labelEn: "Track Order" },
  { href: "/faq", labelFa: "پرسش‌های پرتکرار", labelEn: "FAQ" },
  { href: "/contact", labelFa: "تماس و پشتیبانی", labelEn: "Contact" },
  { href: "/legal", labelFa: "قوانین و حریم خصوصی", labelEn: "Legal" },
];

const COL_COMPANY = [
  { href: "/about", labelFa: "درباره کاروان", labelEn: "About" },
  { href: "/journal", labelFa: "مجله خرید کاروان", labelEn: "Journal" },
  { href: "/account", labelFa: "سفارش‌های من", labelEn: "Account" },
];

export function SiteFooter() {
  return (
    <footer
      dir="rtl"
      className="border-t border-line-dark bg-ink text-paper [color-scheme:dark]"
    >
      {/* Trust Badges Row */}
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_BADGES.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.titleFa}
                className="flex items-start gap-3 rounded-2xl border border-line-dark bg-ink-soft/80 px-4 py-3.5"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-fa text-xs font-semibold text-paper">{badge.titleFa}</p>
                  <p className="font-fa mt-1 text-[11px] leading-5 text-paper/60">{badge.subFa}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Brand + Bilingual Navigation Columns */}
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="grid gap-10 border-t border-line-dark pt-10 md:grid-cols-[1.45fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <p className="flex flex-wrap items-center gap-2.5">
              <span className="font-fa text-2xl font-bold text-paper">{SITE.nameFa}</span>
              <span className="star-glyph text-base" aria-hidden="true">
                ✳
              </span>
              <span dir="ltr" className="ltr-inline font-display text-lg font-bold text-gold-bright">
                {SITE.name}
              </span>
            </p>
            <p className="font-fa mt-3 max-w-sm text-sm leading-7 text-paper/70">
              دروازه خرید مستقیم و مطمئن از آمازون، ایبی و علی‌اکسپرس برای کاربران ایرانی؛ با قیمت
              نهایی شفاف به تومان، ترجمه هوشمند فارسی و ارسال هوایی تا درب منزل.
            </p>
            <p dir="ltr" className="ltr-inline mt-3 max-w-xs text-xs leading-5 text-paper/45">
              {SITE.description}
            </p>
          </div>

          {/* Link columns */}
          <FooterCol titleFa="خرید و ویترین" titleEn="Shop" links={COL_SHOP} />
          <FooterCol titleFa="پشتیبانی و پیگیری" titleEn="Support" links={COL_SUPPORT} />
          <FooterCol
            titleFa="کاروان و کالکشن‌ها"
            titleEn="Explore"
            links={COL_COMPANY}
            extra={COLLECTIONS.slice(0, 3)}
          />
        </div>
      </div>

      {/* Giant subtle KARWAN outline signature */}
      <div className="overflow-hidden pt-8 select-none" aria-hidden="true">
        <p dir="ltr" className="wordmark-outline text-center text-[18vw] leading-[0.78] opacity-65 lg:text-[14rem]">
          KARWAN
        </p>
      </div>

      {/* Bottom copyright strip — extra mobile padding so nothing hides behind bottom dock */}
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-dark pt-6">
          <p className="font-fa text-xs text-paper/55">
            © <span dir="ltr" className="ltr-inline font-mono2">{new Date().getFullYear()}</span>{" "}
            کاروان (<span dir="ltr" className="ltr-inline font-mono2">KARWAN</span>) — خرید بین‌المللی
            با قیمت شفاف تومانی
          </p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-paper/55">
            <span dir="ltr" className="ltr-inline font-mono2 text-[11px] text-paper/50">
              Amazon ✳ eBay ✳ AliExpress
            </span>
            <span>·</span>
            <span className="font-fa text-gold-bright">تحویل نهایی درب منزل در ایران</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  titleFa,
  titleEn,
  links,
  extra,
}: {
  titleFa: string;
  titleEn: string;
  links: Array<{ href: string; labelFa: string; labelEn: string }>;
  extra?: Array<{ slug: string; title: string; titleFa?: string }>;
}) {
  return (
    <div>
      <p className="flex items-center justify-between gap-2 border-b border-line-dark pb-2.5">
        <span className="font-fa text-xs font-semibold text-gold-bright">✳ {titleFa}</span>
        <span dir="ltr" className="ltr-inline font-mono2 text-[10px] tracking-[0.12em] uppercase text-paper/40">
          {titleEn}
        </span>
      </p>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="group flex items-baseline justify-between gap-2 text-sm text-paper/75 transition-colors hover:text-gold-bright"
            >
              <span className="font-fa">{l.labelFa}</span>
              <span
                dir="ltr"
                className="ltr-inline font-mono2 text-[10px] text-paper/35 transition-colors group-hover:text-gold/80"
              >
                {l.labelEn}
              </span>
            </Link>
          </li>
        ))}
        {extra?.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/collections/${c.slug}`}
              className="group flex items-baseline justify-between gap-2 text-sm text-paper/75 transition-colors hover:text-gold-bright"
            >
              <span className="font-fa">{c.titleFa ?? c.title}</span>
              <span
                dir="ltr"
                className="ltr-inline font-mono2 text-[10px] text-paper/35 transition-colors group-hover:text-gold/80"
              >
                {c.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
