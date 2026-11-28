// Seed journal articles. Run: bun scripts/seed.ts
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const ARTICLES = [
  {
    slug: "landed-price-explained",
    title: "The landed price, explained line by line",
    titleFa: "قیمت نهایی؛ خط به خط",
    excerpt:
      "Why the price at your door differs from the tag on Amazon — item, freight, customs and service, decoded.",
    excerptFa:
      "چرا قیمت روی در خانه با قیمت روی برچسب آمازون فرق دارد؟ کرایه، عوارض و کارمزد را باز می‌کنیم.",
    minutes: 5,
    tag: "Guide",
    body: `## The four lines on every KARWAN price
When you import a product into Iran, the sticker price is only the beginning. Every KARWAN listing shows a transparent landed-cost table built from four lines.

- **Item price** — what the source store charges in USD today.
- **International shipping** — 8% of the item (minimum $5), our consolidated air freight from the offshore hub.
- **Customs & clearance** — 15% of item + shipping, covering import duty and brokerage.
- **Service fee** — 7% of the item (minimum $2): platform, payment, last-mile.

## A worked example
A $60 headset ships for $5.00 (floor), clears customs at $9.75, and carries a $4.20 service fee — a landed total of **$78.95**, shown to you in Toman at the live TGJU rate before you pay.

## Why transparency matters
Aggregators that hide these lines are the reason shoppers distrust imports. KARWAN shows the math on every product page and freezes the rate at checkout so the number you see is the number you pay.`,
  },
  {
    slug: "persian-search-lexicon",
    title: "How KARWAN understands Persian queries",
    titleFa: "کاروان چواست‌وجوی فارسی را می‌فهمد",
    excerpt:
      "گوشی سامسونگ becomes smartphone samsung — inside the fa→en shopping lexicon that powers the engine.",
    excerptFa:
      "از «گوشی سامسونگ» تا smartphone samsung — نگاهی به فرهنگ واژگان خرید موتور جست‌وجو.",
    minutes: 4,
    tag: "Engineering",
    body: `## A lexicon, not a translation engine
Persian shoppers search for «گوشی», «لپ تاپ», «هدفون» — words that must become phone, laptop, headphone before fanning out to English-language stores. KARWAN keeps a curated shopping lexicon (500+ entries and growing) rather than routing queries through machine translation.

## The pipeline
1. Detect script (Persian vs Latin) in real time as you type.
2. Normalize Persian digits (۱۲ → 12) and price intents («زیر ۵۰» → under $50).
3. Map tokens through the lexicon; keep brand names latinized.
4. Fan out the normalized query to all three stores in parallel.

## Fallbacks that never dead-end
If a word is missing from the lexicon, the engine strips it to a wildcard category and warns you on the results page — you always see what the engine understood, in the classification panel above the results.`,
  },
  {
    slug: "three-stores-one-cart",
    title: "Why three stores beat one",
    titleFa: "چرا سه فروشگاه بهتر از یکی است",
    excerpt:
      "Amazon for quality, eBay for refurbished value, AliExpress for price — the triangulation strategy.",
    excerptFa:
      "آمازون برای کیفیت، ایبی برای قیمت بازسازی‌شده، علی‌اکسپرس برای ارزانی — استراتژی مثلث قیمت.",
    minutes: 6,
    tag: "Strategy",
    body: `## Each store has a personality
- **Amazon** — first-party quality, fast stock turnover, reliable review volume. Best for electronics you cannot risk.
- **eBay** — refurbished and collectible depth. A two-year-old flagship at 40% off often out-ranks a new mid-ranger.
- **AliExpress** — access-priced accessories and niche gadgets, with sold-count as the trust signal.

## The triangulation in practice
Run one query and the deduplication engine merges identical listings across stores, then ranks by relevance 45%, rating 25%, reviews 15% and price competitiveness 15%. The top card is usually the store that wins on the *combination*, not a single dimension.

## Reading the badges
Every result card carries its source badge and a LIVE or SIM mode dot — LIVE means the offer was fetched from the real storefront seconds ago; SIM means the store blocked the fetch and we served the best-known cached listing instead. Transparency includes the plumbing.`,
  },
];

async function main() {
  for (const a of ARTICLES) {
    await db.article.upsert({
      where: { slug: a.slug },
      create: a,
      update: a,
    });
  }
  console.log(`seeded ${ARTICLES.length} articles`);
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
