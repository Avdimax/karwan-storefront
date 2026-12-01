import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { QuadCategoryCard } from "@/lib/merchandising";

/**
 * Style 1: 4-Column Neutral Quad-Tile Discovery Grid.
 * Each card holds a Persian heading + 2x2 visual entry tiles on pastel studio tints or full-bleed photos.
 */
export function QuadCategoryGrid({ cards }: { cards: QuadCategoryCard[] }) {
  return (
    <div
      dir="rtl"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 font-fa"
    >
      {cards.map((card) => (
        <article
          key={card.id}
          className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-2xs"
        >
          <Link
            href={card.href}
            className="group flex items-center justify-between gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <h3 className="text-[15px] font-extrabold text-ink transition-colors group-hover:text-gold">
              {card.titleFa}
            </h3>
            <ChevronLeft
              className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-gold"
              aria-hidden="true"
            />
          </Link>

          <div className="mt-3 grid flex-1 grid-cols-2 gap-2.5">
            {card.tiles.map((tile, idx) => {
              const isPhoto = tile.tintBg === "photo";
              return (
                <Link
                  key={`${card.id}-tile-${idx}`}
                  href={tile.href}
                  className="group/tile flex flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  {isPhoto ? (
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-paper-soft">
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
                  ) : (
                    <div
                      className="relative aspect-[4/3] w-full overflow-hidden rounded-xl p-1.5"
                      style={{ backgroundColor: tile.tintBg }}
                    >
                      <div className="h-full w-full overflow-hidden rounded-lg">
                        <img
                          src={tile.image}
                          alt={tile.labelFa}
                          width={400}
                          height={300}
                          loading="lazy"
                          decoding="async"
                          className="block h-full w-full object-cover mix-blend-multiply motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover/tile:scale-105"
                        />
                      </div>
                    </div>
                  )}

                  <span className="mt-1.5 line-clamp-1 text-xs font-medium text-ink/90 transition-colors group-hover/tile:text-ink">
                    {tile.labelFa}
                  </span>
                </Link>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}
