# 04 — Phased Transformation Roadmap (Design + Full-Stack Stages)

**Goal:** Turn `karwan-storefront-template` into the production-ready, app-grade KARWAN Marketplace Hub systematically across **5 engineering & design phases**—ensuring every stage ships working, testable user value without breaking existing search/checkout flows.

---

## High-Level Architecture Evolution

```
[Client: RTL-First App Shell (Desktop Mega-Header + Mobile Bottom Dock + View Transitions)]
       │
       ├──► Tier 1 (<60ms): /api/search/suggest  ──► Indexed ProductCache (FTS5 / pg_trgm) + FA/EN Lexicon + Trending
       ├──► Tier 2 (<900ms): /api/search/unfurl  ──► Direct ASIN / Item ID / Alibaba URL Extractor + Landed Math
       ├──► Tier 3 (Curated): /, /collections, /hub/[electronics|shoes|pc-parts]
       │         └──► Served from Pre-Warmed Merchandising Tables (Zero cold-scrape wait; background worker refresh)
       └──► Tier 4 (Live Fan-Out): /api/search/stream (SSE Progressive Results)
                 └──► Parallel Store Adapters: [Amazon US/AE] + [eBay Browse API] + [AliExpress] + [Alibaba B2B]
```

---

## Phase 1: Brand Foundation, RTL-First Design System v2 & App-Like Shell
**Objective:** Eliminate the "developer prototype" look immediately and establish an app-grade mobile & desktop shell.

### Design Deliverables
- Self-hosted font pipeline (`Vazirmatn` Variable + `Plus Jakarta Sans` / `Geist`) replacing external Google/jsDelivr CDN links for instant load on Iranian networks.
- **RTL-First Layout (`dir="rtl"`)** with bilingual utility support, Persian numerals (`۰–۹`), and **Toman-First Price Hierarchy** (`PriceTag v2`: bold Toman landed/source toggle, clean secondary USD, zero raw Rial noise).
- **App-Like Mobile Shell:**
  - Persistent 5-tab blurred **Bottom Navigation Dock** (`Home · Categories · Search/Paste Link · Cart · Account`).
  - `vaul` slide-up Bottom Sheets replacing stacked mobile menus and filter sidebars.
  - Route View Transitions + skeleton shimmer polish.
- **Desktop Mega-Header:** Sticky omnibox centerpiece + Multi-column Visual Category Mega-Menu + Live FX Sparkline pill (*PanoplyStore* widget style).

### Full-Stack Deliverables
- Clean up `ProductCard.tsx`: remove `SIM`, `81% MATCH`, and raw `ASIN` clutter from primary consumer view; move technical provenance into a clean collapsible *"Source & Price Transparency"* drawer.
- Strict quality gate on carousels: filter out unpriced (`priceUsd === null`) and `SIM` mock items from consumer-facing hero/home rails; seed high-integrity cached real offers as fallback.

---

## Phase 2: Instant Predictive Search Bar, Live URL Unfurler & Progressive Streaming
**Objective:** Make the search bar feel magical—responding within milliseconds *before* the user presses Enter.

### Design Deliverables
- **Omnibox Command Palette (`cmdk`)** for Desktop & Full-Screen Native Search Overlay for Mobile.
- **0ms Intent Detection Chips** inside the input: Persian→English live translation preview, automatic Toman/USD price-cap chip, category/brand auto-pill, and Store scope selector.
- **Split Instant Dropdown:** Left pane (autocomplete queries, category jumps, official brand hubs) + Right pane (4–6 instant visual product cards with Toman prices).
- **Instant Link Unfurl Card:** Pasting any Amazon, eBay, AliExpress, or Alibaba URL immediately previews the product card, landed Toman breakdown, and direct `Add to Cart` inside the search overlay.

### Full-Stack Deliverables
- Add full-text search index (`SQLite FTS5` locally → `PostgreSQL pg_trgm` / `Meilisearch` in prod) over `ProductCache` (`title`, `titleFa`, `brand`, `category`) + `FA_EN_LEXICON` (expanded from 90 to 1,000+ Persian shopping terms across electronics, sneaker models, and PC hardware).
- Build `GET /api/search/suggest` (`< 60ms` p95 latency) and `POST /api/search/unfurl`.
- Upgrade `/api/search` to **Server-Sent Events (SSE) / Streaming** so fast stores (cached / AliExpress / eBay API) render results in `< 500ms` while slower live fetches + LLM translations stream in progressively instead of blocking for 5 seconds.

---

## Phase 3: Specific Product Heroes, Merchandised Collections & Alibaba Adapter
**Objective:** Transform KARWAN from a blank search box into a visually rich discovery marketplace.

### Design Deliverables
- **Medagang-Style Bento Hero Stage:** Multi-slide studio product cutout carousel with floating interactive `+` price/store hotspots + side bento cards (*Flash Global Deal*, *Paste-a-Link Quick Importer*).
- **Circular Story Category Rail** (*ShopQue* style) + Mid-page Promotional Campaign Banners.
- **Merchandised Product-Line Collection Pages:** Editorial hero banner, sub-collection filter chips, brand strip, and curated multi-store comparison rows.

### Full-Stack Deliverables
- **Prisma Schema Upgrade (v2):**
  - `CuratedCollection` & `CollectionItem` models (editorial banners, pinned hero products, multi-query recipes, background refresh schedule).
  - Upgrade `ProductCache` with `imagesJson` (multi-image gallery!), `brand`, `variantsJson` (sizes/colors/capacities), `weightKg`, `condition` (`NEW` | `REFURBISHED` | `USED`), and `moq` / `tierPricesJson`.
- **New `alibabaAdapter` (`src/lib/catalog/adapters/alibaba.ts`):**
  - Support Alibaba wholesale search & product links: MOQ badge (`Min. Order: 2–10 pcs`), volume price tiers (`\$12.50 @ 2+`, `\$9.80 @ 50+`), Verified Supplier years, and Air vs Sea Cargo freight estimator.
- **Fix Amazon US/UAE Price Extraction & Background Warming:** Bind US/UAE delivery postal session in offshore fetch worker so Amazon prices resolve 99%+ of the time, and run scheduled background refresh jobs so Home & Collection pages load in `< 150ms` SSR/ISR!

---

## Phase 4: The Three Dedicated Vertical Hubs (Electronics, Shoes, Computer Parts)
**Objective:** Launch specialized micro-storefronts tailored to the highest-demand cross-border categories for Iranian buyers.

### 4.1 `/hub/electronics` (Digital & Electronics)
- Medagang dark-tech hero + sub-vertical bento (`Phones · Audio · Watches · Cameras · Handheld Gaming`).
- **Automated Iran Mobile Gomrok / IMEI Registry Fee Calculator** integrated into `landed.ts` for phones/LTE tablets.
- Lithium battery air-safety rules + `New vs Renewed/Refurbished` filter + 3-item Spec Comparison Drawer.

### 4.2 `/hub/shoes` (Sneakers & Global Footwear)
- Editorial `4:5` portrait grid + Brand Strip (`Nike · New Balance · Adidas · ASICS · Hoka · Salomon`).
- **"My Foot Size" Persistent Converter (`EU ↔ US Men/Women ↔ UK ↔ CM`)** filtering available variants across Amazon & eBay.
- Colorway swatch preview on cards + Authenticity badge + *"Ship Without Outer Shoebox (Save Air Freight)"* toggle on PDP/Cart.

### 4.3 `/hub/pc-parts` (Computer Parts & Hardware)
- Carbon-matte hardware theme + Spec-pill extraction (`VRAM · Socket · Chipset · Wattage · Form Factor`) on cards.
- Hardware compatibility facets (`AM5`, `LGA1700`, `DDR5`, `PCIe 5.0`).
- **PC Build Consolidation Tray:** Combine multiple parts across stores into one consolidated hub shipment with live weight-tier shipping savings and socket/RAM compatibility alerts.

---

## Phase 5: True Weight-Based Landed Engine, Production Auth, ZarinPal & Tracking PWA
**Objective:** Harden commerce operations, trust, and retention for real-money scale in Iran.

### Deliverables
- **Category & Weight-Aware Landed Pricing Engine (`landed v2`):**
  - Replace flat `8%` shipping with `categoryWeightEstimate` (or parsed item weight from Amazon/Alibaba specs) × `$/kg` hub air/sea rate + category customs duty % + consolidated multi-item cart discount!
- **Rich Multi-Image & Variant PDP:** Embla swipeable gallery with pinch-zoom, variant selector matrix (updating price per size/color), 30-day price/FX sparkline (*PanoplyStore* pattern), and sticky mobile Add-to-Cart bar.
- **Iran Production Stack:**
  - **SMS OTP Auth** (Kavenegar / Melipayamak) + persistent DB Wishlist & Price-Drop Alerts ("Alert me on Telegram/SMS when under ۱۰ میلیون تومان").
  - **ZarinPal / IDPay Live Gateway** verification + Toman Wallet for instant refunds/price adjustments (*ShopQue* Profile pattern).
  - **Installable PWA (`manifest.webmanifest`)** so Iranian iOS & Android users can "Add to Home Screen" and use KARWAN identically to a native mobile app without App Store restrictions!

---

## Milestone Summary Matrix

| Phase | Focus | Primary User Impact | Est. Effort |
| :--- | :--- | :--- | :---: |
| **Phase 1** | Design System v2, RTL-First, Mobile Bottom Dock & Card Cleanup | Feels like a real Persian-first luxury app on mobile & desktop | 1–1.5 wks |
| **Phase 2** | Instant Predictive Omnibox, URL Unfurler & Streaming Search | Zero-wait live suggestions & instant link pricing before pressing Enter | 1–1.5 wks |
| **Phase 3** | Bento Product Heroes, Curated Collections, Multi-Image PDP & Alibaba | Visually stunning storefront; browsable collections; wholesale + retail | 1.5–2 wks |
| **Phase 4** | Dedicated Electronics, Shoes & PC Parts Hubs | Category-defining UX (IMEI math, EU/US shoe sizing, PC compatibility tray) | 2–2.5 wks |
| **Phase 5** | Weight-Based Landed Math, OTP Auth, ZarinPal, Wallet & PWA | Full commercial launch readiness & native installable app feel | 1.5–2 wks |
