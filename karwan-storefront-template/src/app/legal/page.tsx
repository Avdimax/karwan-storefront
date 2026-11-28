// Legal — terms & privacy (combined, template-grade placeholders).
export const metadata = { title: "Terms & privacy" };

const SECTIONS: Array<{ h: string; ps: string[] }> = [
  {
    h: "✳ Terms of service",
    ps: [
      "KARWAN is a cross-border shopping aggregator. We surface offers from third-party stores (Amazon, eBay, AliExpress), estimate landed costs, and coordinate import into Iran. We are not the manufacturer and, unless stated otherwise, not the seller of the underlying goods.",
      "Prices shown at search time are estimates; the binding figure is the landed total frozen at checkout. Rate snapshots (TGJU) are stored on each order row and define the Toman you pay.",
      "Import duties and air-freight rules follow the Islamic Republic of Iran's customs regulations. Restricted categories (oversized batteries, liquids above limits, counterfeit goods) are flagged before purchase and may be cancelled with a full refund.",
      "Delivery windows (7–12 days door-to-door air) are estimates from our offshore consolidation hub; force-majeure and customs backlogs may extend them. Orders cancelled before consolidation are refunded in full.",
    ],
  },
  {
    h: "✳ Privacy",
    ps: [
      "We store the minimum needed to operate commerce: your email and shipping details on orders, search queries in anonymous telemetry (SearchLog), and newsletter emails you explicitly submit. Persian product-title translations are cached permanently — but they contain no personal data.",
      "Passwords are never stored in this template milestone; the account page is an email-based demo lookup. Production replaces it with a full auth stack (OTP via Kavenegar) and hashed credentials.",
      "We never sell personal data. Payment details are handled by ZarinPal; we store only the gateway reference and status.",
      "Data erasure requests: write from your order email to support and we will remove order-linked records within 30 days, keeping only what tax and customs law requires.",
    ],
  },
];

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="num-chip">✳ LEGAL / حقوقی</p>
      <h1 className="font-display-caps mt-2 text-4xl font-bold text-ink">
        The fine print, <span className="text-gold-grad">readable.</span>
      </h1>
      {SECTIONS.map((s) => (
        <section key={s.h} className="mt-10">
          <h2 className="font-display-caps text-2xl font-bold text-ink">{s.h}</h2>
          {s.ps.map((p, i) => (
            <p key={i} className="mt-4 text-[15px] leading-7 text-ink/80">
              {p}
            </p>
          ))}
        </section>
      ))}
      <p className="mt-12 rounded-xl bg-paper-soft px-4 py-3 font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">
        template milestone — replace with jurisdiction-reviewed counsel text before launch
      </p>
    </div>
  );
}
