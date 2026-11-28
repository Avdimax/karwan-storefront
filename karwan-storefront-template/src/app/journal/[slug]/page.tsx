// Journal article — markdown-lite renderer (## headings, - bullets, **bold**).
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const a = await db.article.findUnique({ where: { slug } });
  return { title: a?.title ?? "Article" };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await db.article.findUnique({ where: { slug } });
  if (!article) notFound();

  const blocks = article.body.split("\n").filter((l) => l.trim().length > 0);

  return (
    <div className="min-h-[70vh]">
      <div className="border-b border-border bg-paper-soft/60">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <Link
            href="/journal"
            className="inline-flex items-center gap-1.5 font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground hover:text-ink"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden /> journal
          </Link>
        </div>
      </div>

      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-ink px-2 py-1 font-mono2 text-[9px] tracking-widest uppercase text-gold-bright">
            {article.tag}
          </span>
          <span className="font-mono2 text-[10px] text-muted-foreground">
            {article.minutes} min read · {new Date(article.publishedAt).toLocaleDateString("en-US")}
          </span>
        </div>
        <h1 className="font-display mt-4 text-3xl leading-tight font-bold text-ink sm:text-4xl">
          {article.title}
        </h1>
        <p dir="rtl" className="font-fa mt-2 text-lg text-ink/75">{article.titleFa}</p>
        <p className="mt-4 rounded-xl bg-paper-soft px-4 py-3 text-sm leading-6 text-muted-foreground">
          {article.excerpt}
        </p>

        <div className="mt-8 space-y-4">
          {blocks.map((line, i) => {
            const t = line.trim();
            if (t.startsWith("## ")) {
              return (
                <h2 key={i} className="font-display-caps pt-6 text-2xl font-bold text-ink">
                  <span className="text-gold">✳</span> {t.slice(3)}
                </h2>
              );
            }
            if (t.startsWith("- ")) {
              return (
                <p key={i} className="flex gap-2 text-[15px] leading-7 text-ink/85">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                  <span dangerouslySetInnerHTML={{ __html: inline(t.slice(2)) }} />
                </p>
              );
            }
            const numbered = /^\d+\.\s/.test(t);
            if (numbered) {
              return (
                <p key={i} className="flex gap-3 text-[15px] leading-7 text-ink/85">
                  <span className="font-mono2 shrink-0 text-gold">{t.match(/^(\d+)\./)?.[1]}</span>
                  <span dangerouslySetInnerHTML={{ __html: inline(t.replace(/^\d+\.\s*/, "")) }} />
                </p>
              );
            }
            return (
              <p
                key={i}
                className="text-[15px] leading-7 text-ink/85"
                dangerouslySetInnerHTML={{ __html: inline(t) }}
              />
            );
          })}
        </div>

        {/* fa excerpt */}
        <div className="mt-12 rounded-2xl border border-border bg-card p-6">
          <p className="num-chip">✳ خلاصه فارسی</p>
          <p dir="rtl" className="font-fa mt-2 leading-7 text-ink/85">{article.excerptFa}</p>
        </div>
      </article>
    </div>
  );
}

/** minimal **bold** inline renderer (no markdown dep needed). */
function inline(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-ink">$1</strong>');
}
