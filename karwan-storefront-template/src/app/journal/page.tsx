// Journal index — seeded buying guides from the Article table.
import Link from "next/link";
import { db } from "@/lib/db";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/kit/Reveal";
import { NewsletterForm } from "@/components/kit/NewsletterForm";

export const metadata = { title: "Journal" };
export const dynamic = "force-dynamic";

export default async function JournalPage() {
  const articles = await db.article.findMany({ orderBy: { publishedAt: "desc" } });

  return (
    <div className="min-h-[70vh]">
      <div className="bg-grid-dark bg-ink">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="num-chip">✳ JOURNAL</p>
          <h1 className="font-display-caps mt-2 text-4xl font-bold text-paper sm:text-5xl">
            Guides for the <span className="text-gold-grad">importer.</span>
          </h1>
          <p dir="rtl" className="font-fa mt-3 text-paper/60">
            راهنمای خرید، ریاضیات گمرک و ترفندهای جست‌وجو — برای واردکننده ایرانی
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {articles.map((a, i) => (
            <Reveal key={a.slug} delay={i * 80}>
              <Link
                href={`/journal/${a.slug}`}
                className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-[0_10px_36px_-14px_rgba(10,10,11,0.3)]"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-ink px-2 py-1 font-mono2 text-[9px] tracking-widest uppercase text-gold-bright">
                    {a.tag}
                  </span>
                  <span className="font-mono2 text-[10px] text-muted-foreground">{a.minutes} min</span>
                </div>
                <h2 className="font-display mt-4 text-lg leading-snug font-bold text-ink group-hover:underline decoration-gold decoration-2 underline-offset-4">
                  {a.title}
                </h2>
                <p dir="rtl" className="font-fa mt-1 text-sm text-muted-foreground">{a.titleFa}</p>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{a.excerpt}</p>
                <p className="mt-auto inline-flex items-center gap-1 pt-4 font-mono2 text-[10px] tracking-widest uppercase text-gold">
                  read <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </p>
              </Link>
            </Reveal>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border border-border bg-paper-soft px-6 py-8 text-center">
          <p className="font-display-caps text-2xl font-bold text-ink">One useful email a week</p>
          <p dir="rtl" className="font-fa mt-1 text-sm text-muted-foreground">هفته‌ای یک ایمیل مفید</p>
          <div className="mt-5 flex justify-center">
            <NewsletterForm />
          </div>
        </div>
      </div>
    </div>
  );
}
