# Information Architecture — KARWAN Storefront

Deliverable for the request *"first enlist and reason all the pages and tabs and
elements our website should have"*. Every route, tab and element below exists for
a stated reason tied to the platform's promise: **smart search across three world
stores with honest, Iran-ready pricing.**

## 0. Brand & template

- **Template base:** Vortek – Futuristic Tech & VR Website (.fig). Analysis of the
  file: monochrome futuristic system — near-black `#0A0A0B` ↔ off-white `#F5F5F3`
  alternating sections; giant uppercase display type; outline-wordmark signature
  (the huge "VORTEK" footer); thin 1px borders; rounded-2xl cards; ✳ star glyphs;
  marquee ticker strips; numbered section labels; product imagery floating on dark.
- **Fusion:** gold accent `#C9A24B` (from the client's gold-on-black brand marks)
  as the single accent — CTAs, live-rate chips, match scores, totals.
- **Brand:** KARWAN / کاروان ("trade caravan"). All copy centralized in
  `src/lib/site.ts` for one-line rebranding.

## 1. Global elements (every page)

| Element | Reason |
|---|---|
| Sticky header: wordmark ✳ + nav + compact search + FX chip + cart count | search is the product — it must never be more than one click away |
| Nav tabs: Collections · Stores · Deals · Journal · About | covers browsing, transparency, bargains, content, trust |
| Marquee ticker (home/cart) | live FX + value props, Vortek signature device |
| Footer with giant outline wordmark | brand close; 4 link columns; bilingual note |
| `font-fa` Persian accents on key headings | the audience is Iranian — Persian is a first-class citizen |
| Gold star glyph ✳ | template's decorative motif, used consistently |

## 2. Routes (16)

| # | Route | Type | Reason / key elements |
|---|---|---|---|
| 1 | `/` | server | Single entry proving the 3 promises: hero **smart-search panel** (EN/FA/URL detection chips, advanced panel: store toggles, per-store limit, price-intent hint, pipeline hints), example chips, stat strip, **how-it-works 01→03**, **3 store carousels** with LIVE/SIM badges + refresh, **landed-cost explainer** (worked example), collections grid, journal teaser, newsletter |
| 2 | `/search?q=` | client | Search must be shareable. Dark query header, **engine receipt** (classification, keywords, category/brands, price intent, notes, per-store telemetry), filter rail (stores / max price USD / min rating / sort), ranked grid with match %, merged-offer badges, Persian subtitles, warnings |
| 3 | `/product/[store]/[id]` | server | The dynamic PDP from the spec: source offer → breadcrumb, image, dual price **and** landed estimate, Persian title + **LLM description (cached)**, specs table, add-to-cart w/ qty, **landed-cost table line-by-line (dark section)**, related rail from ProductCache |
| 4 | `/collections` | server | Aggregator has no local catalog → collections are curated queries, stated openly ("Curated queries, not catalogs") |
| 5 | `/collections/[slug]` | server | Live engine run with editorial framing + "refine in search" escape hatch |
| 6 | `/stores` | server | Transparency: LIVE/SIM status matrix per store, strategy notes (offshore worker / Browse API ready), per-store metrics, live rails |
| 7 | `/deals` | server | Surfaces the engine's price-intent feature: tier tabs ($25/$50/$100/$250) → capped live search |
| 8 | `/cart` | client | qty steppers, per-line landed estimate, FX snapshot ticker, totals block (subtotal / freight+customs+service / landed / Toman) |
| 9 | `/checkout` | client | 3 steps (details → review → payment): Iran fields (city, postal), **ZarinPal Toman payment panel**, order → DB, KRW- code |
| 10 | `/account` | client | email-based order lookup (demo auth boundary, documented), status chips, wishlist grid (localStorage) |
| 11 | `/track?code=` | client | 5-stage progress line (PENDING_PAYMENT → PAID → PROCESSING → SHIPPED → DELIVERED), contents + frozen totals |
| 12 | `/journal` | server | SEO + trust content from `Article` table |
| 13 | `/journal/[slug]` | server | markdown-lite renderer + Persian summary card |
| 14 | `/faq` | server | The #1 objection (customs/shipping math) — 6 bilingual Q&As, native `<details>` accordion |
| 15 | `/about` | server | Explains the offshore fetch-worker model + 6-step pipeline grid |
| 16 | `/contact` | client | Form → DB (`ContactMessage`); direct + logistics aside |
| — | `/legal` | server | Terms & privacy readable, template milestone note |
| — | `not-found` | — | Giant outline **404** + search escape hatch |

## 3. Element-level reasoning (highlights)

- **Engine receipt on /search** — the aggregator's differentiator is *understanding*;
  showing "what the engine understood" (type, language, normalized query, notes,
  per-store mode/latency) converts a black box into a trust device.
- **LIVE vs SIM dots** — every rail/card shows fetch mode. Honesty about plumbing is
  deliberate: SIM ≠ broken; it means the store blocked anonymous fetch and the
  best-known listing is served (documented on /stores).
- **Match % badges & ×N merged chips** — expose ranking + dedup, the invisible work.
- **Landed table on PDP instead of one blended number** — the R&D doc's core finding:
  opaque landed pricing is why Iranian shoppers distrust resellers.
- **FX ticker + frozen-at-checkout rate** — dual-currency only helps if the rate is
  sourced, stamped and stored (TGJU snapshot on every Order row).
- **Newsletter band, journal, FAQ** — SEO surface + objection handling for a
  marketplace where trust is the conversion bottleneck.

## 4. Tabs & states inventory

- Header states: default / scrolled (shadow) / mobile drawer / FX-chip hidden on narrow screens.
- Card states: default / hover (lift + border) / SIM badge / merged badge / no-price ("price on request" + disabled cart) / wishlist toggled.
- Search states: idle hint / loading skeleton w/ pipeline verb / results / filtered-empty / engine receipt / warnings.
- Rail states: skeleton / payload / error note / refreshing spinner.
- Order states: PENDING_PAYMENT → PAID → PROCESSING → SHIPPED → DELIVERED / CANCELLED.
- Empty states: cart, orders, wishlist, collection, deals — each with a Persian line and a CTA.
