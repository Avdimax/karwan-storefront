// Home section that puts the smart search at the centre of the page.
// The three examples are real: each runs the same search a shopper would.
import Link from "next/link";
import { Languages, Link2, Wallet } from "lucide-react";
import { SmartSearch } from "@/components/kit/SmartSearch";
import { STORE_META, type StoreId } from "@/components/storefront/shared";

export interface StageExample {
  kind: "persian" | "link" | "budget";
  typedFa: string;
  /** what the shopper types (may be a URL) */
  query: string;
  understoodFa: string;
}

const ICONS = { persian: Languages, link: Link2, budget: Wallet } as const;
const TITLES = {
  persian: "به فارسی بنویسید",
  link: "لینک را بچسبانید",
  budget: "بودجه را بگویید",
} as const;

export function SmartSearchStage({ stores, examples }: { stores: StoreId[]; examples: StageExample[] }) {
  return (
    <section id="smart-search" aria-labelledby="smart-search-title" className="tile-motif scroll-mt-24 rounded-xl px-5 py-8 text-white sm:px-10 sm:py-12">
      <div className="mx-auto max-w-3xl text-center">
        <h2 id="smart-search-title" className="text-2xl font-extrabold leading-[1.35] sm:text-[2rem]">
          یک جست‌وجو، همه‌ی فروشگاه‌های جهان
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
          کاروان هم‌زمان در {stores.map((s) => STORE_META[s].fa).join(" و ")} می‌گردد، نتیجه‌ها را کنار هم می‌گذارد و قیمت تمام‌شده تا ایران را به تومان نشان می‌دهد.
        </p>
      </div>

      <div className="mx-auto mt-7 max-w-3xl">
        <SmartSearch variant="stage" stores={stores} />
      </div>

      <ul className="mx-auto mt-8 grid max-w-5xl gap-3 sm:grid-cols-3">
        {examples.map((ex) => {
          const Icon = ICONS[ex.kind];
          const isUrl = ex.kind === "link";
          return (
            <li key={ex.kind}>
              <Link
                href={`/search?q=${encodeURIComponent(ex.query)}`}
                className="group/ex flex h-full flex-col rounded-xl border border-white/12 bg-white/[0.06] p-4 transition-colors hover:border-saffron/70 hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
              >
                <span className="flex items-center gap-2 text-sm font-bold text-gold-bright">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {TITLES[ex.kind]}
                </span>
                <span
                  dir={isUrl ? "ltr" : "rtl"}
                  className="mt-3 block truncate rounded-md bg-white px-3 py-2 text-sm text-ink"
                  title={ex.typedFa}
                >
                  {ex.typedFa}
                </span>
                <span className="mt-2.5 text-[13px] leading-6 text-white/75">{ex.understoodFa}</span>
                <span className="mt-auto pt-3 text-[13px] font-semibold text-white underline-offset-4 group-hover/ex:underline">
                  امتحانش کنید
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
