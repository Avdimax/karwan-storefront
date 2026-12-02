# Visual Overhaul Plan — "Lapis & Saffron" storefront

Branch: `visual-overhaul` · Scope: look and feel, merchandising components, smart‑search presentation, and **honest carousel data**. Back‑office, payments and auth are out of scope (see `KARWAN-Analysis-and-Production-Plan.md`).

---

## 1. Problems this pass fixes

| # | Problem today | Evidence |
|---|---|---|
| P1 | **Inconsistent visual language.** Gold‑on‑obsidian Vortek hero, emerald/crimson/slate Amazon‑style bands, dark bento cards, mono uppercase telemetry labels and pastel quad tiles all share one page. There are 7 different card treatments. | `page.tsx`, `ThemedLineupBand`, `CampaignBentoGrid`, `QuadCategoryGrid`, `StoreRail`, `ProductCard` |
| P2 | **Carousels behave differently.** Some use native scroll with arrows, some are grids, some snap and some don't. Arrow position, card width and price format differ per rail. | the same files |
| P3 | **Fake or mock product data on the consumer path.** `HERO_SPOTLIGHTS`, `THEMED_LINEUP_BANDS` and `CAMPAIGN_BENTO_*` carry hard‑coded prices and discounts. The eBay rail is 100% simulated (stock photos, price × 0.96, links to an eBay search page). Scrape failures silently backfill curated items into Amazon and AliExpress rails. | `merchandising.ts`, `site.ts`, `sim.ts`, `carousel.ts`, `ebay.ts` |
| P4 | **Links don't land where they claim.** Fake items link to `/product/{store}/KRW-…`, which isn't a real listing, or to a marketplace *search* page instead of the product. | `sim.ts:toRawOffer` |
| P5 | **Smart search, the core differentiator, is visually buried.** It's an input inside a hero column with no instant feedback until Enter is pressed. | `SearchPanel`, `SiteHeader` |

## 2. Design direction

**Subject:** a Persian caravanserai for world products. The traveller (shopper) arrives at one gate (search) and reaches every market. **Audience:** Iranian shoppers on phones first, who compare in Toman. **Primary job:** find a real product from a real store and know its final Toman price.

### 2.1 Tokens

| Role | Name | Hex | Use |
|---|---|---|---|
| Primary dark | **Lapis** | `#16233F` | header, category bar, hero overlays, primary buttons |
| Deep dark | Night lapis | `#0E1729` | top utility strip, footer |
| Accent | **Saffron** | `#D9A441` | search button, prices emphasis, focus ring, active states |
| Secondary accent | **Turquoise** | `#1C8C88` | live/verified signals, links, "fetched from store" badges |
| Page | Mist | `#EDF0F4` | page background (cool, so white cards lift, Amazon‑like density) |
| Surface | White | `#FFFFFF` | cards, panels |
| Text | Ink | `#0F172A` | body text (true slate, not tinted black) |
| Deal | Pomegranate | `#C2283A` | discount badges only |

Lapis, turquoise and saffron are the colours of Persian tilework and spice trade. They tie the brand to its story ("caravan") and replace the generic "black + gold luxury" and the random emerald/crimson bands. The existing brand gold stays recognisable as saffron.

**Type:** Vazirmatn for everything Persian (variable weights 400/600/800); Plus Jakarta Sans for Latin product titles and USD figures. **Removed:** JetBrains Mono labels, all‑caps eyebrows, tracking tricks, `font-display-caps`.

**Radius scale (by hierarchy, not one value everywhere):** banners 0 (full‑bleed), section cards 12px, product image wells 8px, chips 999px.
**Elevation:** cards are flat white on mist with no shadow. Shadow is reserved for floating layers (search dropdown, sheets).
**Motion:** one orchestrated moment, the hero slider crossfade. Nothing fades in on scroll. Hover feedback is limited to the product image and title underline. `prefers-reduced-motion` stops autoplay.

### 2.2 Page anatomy (home, desktop, RTL)

```
┌───────────────────────────────────────────────────────────────────────┐
│ utility strip: live rate · track order · language                    │  night lapis
├───────────────────────────────────────────────────────────────────────┤
│ KARWAN  [ ▾ همه فروشگاه‌ها | جست‌وجو به فارسی یا لینک کالا…  | 🔍 ] ♡ 👤 🛒 │  lapis
├───────────────────────────────────────────────────────────────────────┤
│ ☰ همه دسته‌ها | موبایل | کتونی | قطعات کامپیوتر | ساعت | گیمینگ | صوتی …    │  lapis-2 category bar
├───────────────────────────────────────────────────────────────────────┤
│                    HERO SLIDER (full-bleed banners)                   │
│     ‹                 copy + CTA  ·  product photo                ›    │
│ ░░░░░░░░░░░░░░░░░░░ gradient fades into page ░░░░░░░░░░░░░░░░░░░░░░░ │
│ ┌──────────┐┌──────────┐┌──────────┐┌──────────┐   ← category cards  │
│ │ 2×2 tiles││ 2×2 tiles││ 1 image  ││ smart    │     overlap the hero │
│ │ + link   ││ + link   ││ + link   ││ search   │                      │
│ └──────────┘└──────────┘└──────────┘└──────────┘                      │
├───────────────────────────────────────────────────────────────────────┤
│ SMART SEARCH STAGE: one big input · 3 live demos (Persian / link /     │
│ price cap) that run real searches · instant suggestions               │
├───────────────────────────────────────────────────────────────────────┤
│ product carousel (live Amazon)   ‹ [card][card][card][card][card] ›   │
│ product carousel (live AliExpress)                                    │
│ category cards row 2                                                  │
│ product carousel …                                                    │
├───────────────────────────────────────────────────────────────────────┤
│ how pricing works (landed cost) · trust strip · footer                │
└───────────────────────────────────────────────────────────────────────┘
```

Mobile: the search is pinned in the header; the category bar becomes a horizontal pill scroller; the hero is a swipeable 16:10 banner; category cards become a 2‑column grid; carousels are touch‑scroll with snap; the existing bottom dock stays.

### 2.3 Patterns taken from Amazon (layout patterns only, no Amazon branding)

1. **Category bar** under the header: "all categories" drawer trigger plus top department links.
2. **Hero slider:** full‑bleed banner, side arrows, autoplay with pause on hover/focus, bottom gradient that the first card row overlaps.
3. **Category quad cards:** white card, title, 2×2 image tiles with captions, "see more" link.
4. **Product carousels:** titled row, "see all" link, horizontally scrolling cards, side arrows on desktop, scroll‑snap on touch.
5. **Single‑image category card** variant for variety in the same grid.

## 3. Component architecture

| New / rewritten | Responsibility |
|---|---|
| `globals.css` tokens | Lapis & Saffron palette mapped onto the existing token names (`--ink`, `--gold`, …), so untouched pages inherit the new look automatically |
| `kit/Carousel.tsx` | **One** horizontal scroller primitive: scroll‑snap, RTL‑aware arrows, keyboard, reduced motion |
| `kit/HeroSlider.tsx` | Banner slider: crossfade, autoplay, dots, arrows, pause on hover/focus/hidden tab |
| `kit/CategoryCard.tsx` | Quad (2×2) and single‑image variants |
| `kit/ProductTile.tsx` | One product card for every carousel: image well, Persian/English title, Toman price, USD, store chip, rating; links to the real PDP |
| `kit/ProductCarousel.tsx` | Titled row combining `Carousel` and `ProductTile`, with a source line ("fetched live from AliExpress · 12 min ago") |
| `kit/SmartSearch.tsx` | Omnibox: store scope, instant suggestions (`/api/search/suggest`), link detection chip, Persian detection chip, keyboard navigation |
| `kit/SmartSearchStage.tsx` | Home section showcasing the three search abilities with clickable, real examples |
| `kit/SiteHeader.tsx` | Rebuilt: utility strip, lapis header with the omnibox at its centre, category bar |
| `app/page.tsx` | Rebuilt around the anatomy above |
| `api/search/suggest` | Suggestions from `ProductCache` (title/titleFa), the fa→en lexicon, categories and trending queries |

Retired from the home page: `ThemedLineupBand`, `CampaignBentoGrid`, `QuadCategoryGrid`, `StoreRail`, the `HERO_SPOTLIGHTS` hero, `Ticker`, `SectionHead` numbering. Files stay in the repo for now and are removed once no page imports them.

## 4. Data integrity rules for carousels (P3, P4)

1. **Rails are defined as live queries,** not product lists: `lib/catalog/rails.ts` gives each rail a store, a query, a Persian title and a "see all" search link.
2. **Only live, priced, policy‑clean offers render.** No curated or SIM backfill on any consumer surface. A rail with fewer than 4 live items isn't rendered. The page never shows invented prices.
3. **eBay renders only when the Browse API is configured.** Without keys, the eBay rail and the eBay store scope are hidden.
4. **Every product link is real.** A tile links to `/product/{store}/{externalId}` for an ID that came from the store (ASIN, AliExpress item ID). That page links out to the exact listing (`amazon.com/dp/…`, `aliexpress.com/item/….html`). Nothing links to search pages pretending to be products.
5. **Caching:** a per‑rail cache (`RailCache`, 30 min). Stale cache is served immediately while a refresh runs in the background, so the home page never blocks on scraping, and each tile shows its fetch time.
6. **Search results:** SIM offers are dropped from `runSmartSearch` results and never written to `ProductCache`. A store that fails shows an honest "unavailable right now" note.
7. **Static merchandising** (hero banners, category cards) carries **no prices**. Each one links to a real search or collection.

## 5. Build sequence

1. Tokens and base styles (globals) → screenshot check that the old pages still read well.
2. Primitives: `Carousel`, `HeroSlider`, `CategoryCard`, `ProductTile`, `ProductCarousel`.
3. Data: `RailCache` model, `rails.ts`, removal of SIM from the consumer path, eBay gating.
4. Smart search: `/api/search/suggest`, `SmartSearch` omnibox, `SmartSearchStage`.
5. Header and category bar rebuild.
6. Home page rebuild.
7. Align `/search`, `/collections`, `/product` cards and rails to `ProductTile`/`Carousel`.
8. Verify: desktop and mobile screenshots, click‑through of every rail link, `tsc`, `eslint`, `next build`.

## 6. Acceptance criteria

- One card style for products everywhere on the home page. One carousel primitive. One palette.
- 0 hard‑coded prices on the home page. 0 SIM or curated items reachable from the home page or search results.
- Every carousel tile opens a product page whose "view at store" link resolves to the exact listing on the source marketplace.
- The search shows suggestions within one keystroke (debounced at 150 ms), recognises pasted Amazon/AliExpress/eBay links before Enter, and shows the Persian→English interpretation.
- Hero slider: keyboard‑operable, pauses on hover/focus, no autoplay under `prefers-reduced-motion`.
- Responsive from 360px to 1440px with no horizontal page scroll. Typecheck clean and the build passes.
