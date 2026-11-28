// World stores — status matrix + per-store live rails.
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getCarousel } from "@/lib/catalog/carousel";
import { STORE_META, type StoreId } from "@/components/storefront/shared";
import { StoreRail } from "@/components/kit/StoreRail";
import { SectionHead } from "@/components/kit/SectionHead";
import { Reveal } from "@/components/kit/Reveal";

export const metadata = { title: "World stores" };
export const dynamic = "force-dynamic";

const PIPELINES: Record<StoreId, { strategy: string; fa: string; notes: string }> = {
  amazon: {
    strategy: "Live page fetch via offshore worker",
    fa: "دریافت زنده صفحه آمازون از هاب خارج از کشور",
    notes: "Amazon hard-blocks Iranian and datacenter IPs; fetches egress from the offshore fetch worker (DE). Rotating query, 15-min cache.",
  },
  ebay: {
    strategy: "Best-known cached dataset (Browse API ready)",
    fa: "داده کش‌شده (آماده اتصال به Browse API رسمی)",
    notes: "Bot-blocking blocks anonymous scraping; the Browse API free tier (5,000 calls/day) is the production path once keys are provisioned — the adapter contract is already wired for it.",
  },
  aliexpress: {
    strategy: "Live page fetch via offshore worker",
    fa: "دریافت زنده از علی‌اکسپرس",
    notes: "Sold-count signals and lower bot friction make AliExpress the most generous live source; queries rotate hourly with 15-min caching.",
  },
};

export default async function StoresPage() {
  const [amazon, ebay, aliexpress] = await Promise.all([
    getCarousel("amazon", false),
    getCarousel("ebay", false),
    getCarousel("aliexpress", false),
  ]);
  const payloads = { amazon, ebay, aliexpress };

  return (
    <div className="min-h-[70vh]">
      <div className="bg-grid-dark bg-ink">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="num-chip">✳ WORLD STORES</p>
          <h1 className="font-display-caps mt-2 text-4xl font-bold text-paper sm:text-5xl">
            Three sources.<br />
            <span className="text-gold-grad">One contract.</span>
          </h1>
          <p dir="rtl" className="font-fa mt-3 text-paper/60">
            سه فروشگاه جهانی با یک قرارداد یکپارچه — هر لحظه وضعیت اتصال را می‌بینید.
          </p>
        </div>
      </div>

      {/* status matrix */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <SectionHead
          n="01"
          title="Connection status"
          titleFa="وضعیت اتصال"
          blurb="LIVE means offers were fetched from the real storefront in this response. SIM means the store blocked the fetch and the best-known cached dataset was served — the plumbing is transparent on purpose."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {(["amazon", "ebay", "aliexpress"] as StoreId[]).map((s, i) => {
            const p = payloads[s];
            const info = PIPELINES[s];
            return (
              <Reveal key={s} delay={i * 80}>
                <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${STORE_META[s].dot}`} aria-hidden />
                    <span className="font-display text-lg font-bold text-ink">{STORE_META[s].label}</span>
                    <span dir="rtl" className="font-fa text-sm text-muted-foreground">{STORE_META[s].fa}</span>
                    <span
                      className={`ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono2 text-[10px] tracking-widest ${
                        p.mode === "LIVE"
                          ? "bg-live/15 text-emerald-700"
                          : "bg-paper-soft text-muted-foreground"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${p.mode === "LIVE" ? "bg-live" : "bg-muted-foreground/50"}`} />
                      {p.mode}
                    </span>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-ink">{info.strategy}</p>
                  <p dir="rtl" className="font-fa mt-1 text-xs text-muted-foreground">{info.fa}</p>
                  <p className="mt-3 flex-1 text-xs leading-5 text-muted-foreground">{info.notes}</p>
                  <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border font-mono2 text-[10px]">
                    <div className="bg-card px-3 py-2 text-center">
                      <p className="text-ink">{p.items.length}</p>
                      <p className="text-muted-foreground">offers</p>
                    </div>
                    <div className="bg-card px-3 py-2 text-center">
                      <p className="text-ink">{p.ms}ms</p>
                      <p className="text-muted-foreground">fetch</p>
                    </div>
                    <div className="bg-card px-3 py-2 text-center">
                      <p className="text-gold">{p.query}</p>
                      <p className="text-muted-foreground">query</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* rails */}
        <div className="mt-14 space-y-12">
          <Reveal>
            <SectionHead
              n="02"
              title="Live feeds"
              titleFa="فید زنده"
              blurb="Same rails as the homepage — refresh any of them to force a re-fetch."
              right={
                <Link
                  href="/search"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 font-mono2 text-[11px] tracking-widest uppercase text-ink transition-colors hover:border-gold"
                >
                  open search <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              }
            />
          </Reveal>
          <StoreRail store="amazon" initialPayload={amazon} />
          <StoreRail store="ebay" initialPayload={ebay} />
          <StoreRail store="aliexpress" initialPayload={aliexpress} />
        </div>
      </div>
    </div>
  );
}
