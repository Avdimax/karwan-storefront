import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { landedTotal } from "@/lib/landed";
import { fmtTomanFa, fmtUsdClean } from "@/components/storefront/shared";
import type { CampaignBentoCard, CampaignTheme } from "@/lib/merchandising";

const THEME_CLASSES: Record<CampaignTheme, string> = {
  crimson:
    "bg-gradient-to-b from-[#C81E32] to-[#981223] text-white border border-white/15",
  emerald:
    "bg-gradient-to-b from-[#0E5B43] to-[#083B2B] text-white border border-white/15",
  "obsidian-gold":
    "bg-gradient-to-b from-[#17191F] to-[#0A0B0D] text-paper border border-gold/30",
};

/**
 * Style 3: Colored Campaign 4-Column Bento Grid supporting both Mood-Quad
 * category discovery cards (3A) and Priced-Quad mini-product cards (3B).
 */
export function CampaignBentoGrid({
  cards,
  usdIrr,
}: {
  cards: CampaignBentoCard[];
  usdIrr: number;
}) {
  return (
    <div
      dir="rtl"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 font-fa"
    >
      {cards.map((card) => (
        <article
          key={card.id}
          className={`campaign-shimmer relative flex flex-col overflow-hidden rounded-2xl p-4 shadow-sm ${THEME_CLASSES[card.theme]}`}
        >
          <Link
            href={card.href}
            className="group relative z-10 flex items-center justify-between gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <h3 className="text-[15px] font-extrabold text-white">
              {card.titleFa}
            </h3>
            <ChevronLeft
              className="h-4 w-4 shrink-0 text-white/85 transition-transform motion-safe:group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
          </Link>

          {card.variant === "mood-quad" ? (
            <div className="relative z-10 mt-3 grid flex-1 grid-cols-2 gap-2.5">
              {card.tiles.map((tile, idx) => (
                <Link
                  key={`${card.id}-mood-${idx}`}
                  href={tile.href}
                  className="group/tile flex flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white/12 ring-1 ring-white/20">
                    <img
                      src={tile.image}
                      alt={tile.labelFa}
                      width={400}
                      height={300}
                      loading="lazy"
                      decoding="async"
                      className="block h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/tile:scale-105"
                    />
                  </div>
                  <span className="mt-1.5 line-clamp-1 text-xs font-semibold text-white/95">
                    {tile.labelFa}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="relative z-10 mt-3 grid flex-1 grid-cols-2 gap-2.5">
              {card.items.map((item, idx) => {
                const landed = landedTotal(item.priceUsd) ?? item.priceUsd;
                const tomanLabel =
                  usdIrr > 0 ? fmtTomanFa(landed * usdIrr) : "—";
                const hasDiscount =
                  typeof item.originalPriceUsd === "number" &&
                  item.originalPriceUsd > item.priceUsd;

                return (
                  <Link
                    key={`${card.id}-priced-${idx}`}
                    href={item.href}
                    className="group/item flex flex-col rounded-xl bg-white p-2 text-ink shadow-sm transition-shadow hover:shadow-md motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#F8F8F6]">
                      <img
                        src={item.image}
                        alt={item.titleFa}
                        width={400}
                        height={300}
                        loading="lazy"
                        decoding="async"
                        className="block h-full w-full object-cover mix-blend-multiply motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/item:scale-105"
                      />
                    </div>
                    <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-ink">
                      {item.titleFa}
                    </span>
                    <div className="mt-auto flex flex-col gap-0.5 pt-1">
                      <span className="text-[11px] font-extrabold text-ink">
                        {tomanLabel}
                      </span>
                      <div
                        dir="ltr"
                        className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground"
                      >
                        <span>{fmtUsdClean(item.priceUsd)}</span>
                        {hasDiscount && (
                          <span className="line-through text-muted-foreground/60">
                            {fmtUsdClean(item.originalPriceUsd)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
