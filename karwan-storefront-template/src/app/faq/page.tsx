// FAQ — native details/summary accordion (no client JS).
import { FAQ_ITEMS } from "@/lib/site";

export const metadata = { title: "FAQ" };

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="num-chip">✳ FAQ / پرسش‌های پرتکرار</p>
      <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">
        Answers before <span className="text-gold-grad">you ask.</span>
      </h1>

      <div className="mt-10 space-y-3">
        {FAQ_ITEMS.map((f, i) => (
          <details
            key={f.q}
            className="group rounded-2xl border border-border bg-card open:border-ink/40"
            open={i === 0}
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <span className="font-mono2 text-[10px] text-gold">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-display flex-1 text-base font-bold text-ink">{f.q}</span>
              <span dir="rtl" className="font-fa hidden text-xs text-muted-foreground sm:block">{f.qFa}</span>
              <span className="star-glyph text-sm transition-transform group-open:rotate-90">✳</span>
            </summary>
            <p className="border-t border-border px-5 py-4 text-sm leading-7 text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>

      <p className="mt-10 text-center text-sm text-muted-foreground">
        Something else? <a href="/contact" className="text-gold underline decoration-gold/50 underline-offset-4 hover:decoration-gold">Write to us →</a>
      </p>
    </div>
  );
}
