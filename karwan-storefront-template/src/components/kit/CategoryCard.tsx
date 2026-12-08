// Category cards for the grid that overlaps the hero.
// "quad" = 2×2 captioned tiles, "single" = one large image.
// These carry NO prices — every link goes to a real search or collection.
import Link from "next/link";

export interface CategoryTile {
  labelFa: string;
  href: string;
  image: string;
}

export type CategoryCardData =
  | { kind: "quad"; id: string; titleFa: string; moreFa: string; moreHref: string; tiles: [CategoryTile, CategoryTile, CategoryTile, CategoryTile] }
  | { kind: "single"; id: string; titleFa: string; moreFa: string; moreHref: string; image: string; imageAlt: string };

export function CategoryCard({ card }: { card: CategoryCardData }) {
  return (
    <article className="flex h-full flex-col rounded-xl bg-white p-4 sm:p-5">
      <h2 className="text-base font-extrabold leading-7 text-ink sm:text-lg">{card.titleFa}</h2>

      {card.kind === "quad" ? (
        <div className="mt-3 grid flex-1 grid-cols-2 gap-x-3 gap-y-3">
          {card.tiles.map((t) => (
            <Link key={t.href + t.labelFa} href={t.href} className="group/tile block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron">
              <div className="aspect-square overflow-hidden rounded-lg bg-paper">
                <img
                  src={t.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover/tile:scale-[1.04]"
                />
              </div>
              <span className="mt-1.5 block truncate text-[13px] text-ink/85 group-hover/tile:text-turquoise">
                {t.labelFa}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <Link href={card.moreHref} className="group/tile mt-3 block flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron">
          <div className="aspect-[4/5] h-full max-h-[320px] w-full overflow-hidden rounded-lg bg-paper sm:aspect-auto sm:min-h-[260px]">
            <img
              src={card.image}
              alt={card.imageAlt}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover/tile:scale-[1.03]"
            />
          </div>
        </Link>
      )}

      <Link
        href={card.moreHref}
        className="mt-3 inline-block text-[13px] font-semibold text-turquoise underline-offset-4 hover:underline"
      >
        {card.moreFa}
      </Link>
    </article>
  );
}
