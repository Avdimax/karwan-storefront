# 01 — Current Build Audit: UX/UI, Brand & Full-Stack Architecture

**Target Codebase:** [karwan-storefront-template](file:///Users/avdima/Downloads/karwan-storefront-template)  
**Product Goal:** Transform KARWAN from an early technical aggregator prototype into **Iran's premier app-grade international shopping & discovery hub** across **Amazon, eBay, AliExpress, Alibaba**, and global specialty marketplaces.

---

## 1. Executive Summary: The Core Paradigm Gap

The current `karwan-storefront-template` has an impressive **backend foundation** for an early prototype: Next.js 16 (App Router) + React 19 + Tailwind v4 + Prisma (`SQLite` ready for `PostgreSQL`), a working multi-store search pipeline ([engine.ts](file:///Users/avdima/Downloads/karwan-storefront-template/src/lib/catalog/engine.ts)), live TGJU USD→IRR currency snapshots ([fx.ts](file:///Users/avdima/Downloads/karwan-storefront-template/src/lib/catalog/fx.ts)), permanent LLM Persian title caching, and a transparent landed-cost formula ([landed.ts](file:///Users/avdima/Downloads/karwan-storefront-template/src/lib/landed.ts)).

**However, from a Senior Product Design & Consumer Marketplace perspective, the current storefront suffers from a fundamental identity problem:**

> **It is designed like an engineering telemetry dashboard ("Look how our scraper works"), whereas Iranian shoppers need an aspirational, curated, app-like global department store ("Look at these incredible world products I can effortlessly browse and receive at my door in Toman").**

### Scorecard Snapshot

| Dimension | Current Score | Diagnosis |
| :--- | :---: | :--- |
| **Visual Merchandising & Product Heroes** | **3 / 10** | Zero product photography above the fold; text-only hero; glyph-only collection boxes; red `SIM` placeholder SVGs exposed on Home. |
| **Persian / RTL Consumer Ergonomics** | **4 / 10** | `<html lang="en">` LTR-locked; English uppercase dominates; USD is giant while Toman—the currency users think and pay in—is tiny secondary monospace. |
| **Predictive Search & Discovery** | **3.5 / 10** | Static `<input>` with zero live typeahead, zero instant product/category previews, zero URL paste unfurling, and 3–8s synchronous wait after Enter. |
| **Category & Vertical Depth** | **2.5 / 10** | Flat 8-item saved-query list; no mega-menu, no sub-categories, no dedicated UX for Electronics (IMEI registry), Shoes (sizing), or PC Parts (compatibility). |
| **App-Like Mobile Experience** | **3 / 10** | Responsive desktop squeeze; no bottom tab bar, no bottom sheets (`vaul` installed but unused), truncated search placeholder, greyed-out CTA appearance. |
| **Backend Scalability & Data Model** | **5.5 / 10** | Good adapter abstraction, but lacks Alibaba, multi-image galleries, variants (size/color/socket), weight-based freight math, and instant search indexing. |

---

## 2. Detailed UI / UX & Visual Audit

### 2.1 Homepage & Above-the-Fold Experience ([page.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/page.tsx))
1. **No Product Imagery Above the Fold:** The hero ([page.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/page.tsx#L42-L87)) is 100% typography (`SHOP THE WORLD. SHIP TO IRAN.`) on a faint grid. First-time visitors cannot *see* flagship phones, sneakers, GPUs, or curated store drops without scrolling two viewports down.
2. **Developer-Speak Instead of Shopper Value:**
   - Hero stat strip ([page.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/page.tsx#L70-L84)) displays `"45% ranking weight on relevance"` and `"3 stores fanned out in parallel"`. Shoppers care about **Authentic Global Brands**, **100% Guaranteed Customs Clearance**, **Toman Price Lock**, and ** consolidation from Amazon/eBay/Alibaba**.
   - Collections header ([collections/page.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/collections/page.tsx)) literally says *"CURATED QUERIES, NOT CATALOGS"*. While technically true under the hood, telling shoppers "we have no catalog" undermines brand authority.
3. **Broken Visual Trust in Live Store Carousels ([StoreRail.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/components/kit/StoreRail.tsx)):**
   - **Amazon Geo-Hidden Prices:** In [amazon.ts](file:///Users/avdima/Downloads/karwan-storefront-template/src/lib/catalog/adapters/amazon.ts#L34-L50), Amazon hides prices when no US delivery ZIP session is bound, causing the entire Amazon homepage rail to display `"price on request"` on every single card.
   - **eBay Red `SIM` Placeholders:** Because eBay production keys are absent, the homepage renders five identical bright-red `V — Vintage Watch (SIM)` placeholder graphics. Exposing simulated mock data on a consumer homepage destroys credibility instantly.
   - **Uncurated Price Whiplash:** AliExpress rotates generic `\$0.33` car phone mounts right below `\$250` items with no editorial tiering.

### 2.2 Search Input & Discovery UX ([SearchPanel.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/components/kit/SearchPanel.tsx) & [SearchClient.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/search/SearchClient.tsx))
1. **Dead Input Before Enter:** Typing in `SearchPanel` or `SiteHeader` only toggles a tiny `FA→EN` or `URL` badge ([SearchPanel.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/components/kit/SearchPanel.tsx#L64-L74)). There is **no live dropdown**, no instant results from `ProductCache`, no category shortcuts, no brand pills, and no trending searches.
2. **Disabled CTA Looks Broken on Mobile:** When `query` is empty (`disabled={!query.trim()}`), the giant `SEARCH` button renders washed-out grey (`opacity-40`) spanning the full mobile width, looking like an inactive form error.
3. **Pasted URL Missed Opportunity:** Pasting an Amazon/eBay/AliExpress/Alibaba link simply pushes `/search?q=<url>` and extracts slug keywords—losing the exact ASIN/item variant instead of **instantly unfurling the exact product card** inside the search bar before the user even presses Enter.
4. **Heavy Engine Receipt Pushing Products Below the Fold:** On `/search` ([SearchClient.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/search/SearchClient.tsx#L120-L183)), a dark banner + a giant `ENGINE RECEIPT` telemetry box (`RAW 36 → UNIQUE 33 · TRANSLATION ZAI-LLM+CACHE · LOG #18`) pushes actual product cards >500px down the screen.
5. **Shallow Filtering:** Client-side filters ([SearchClient.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/search/SearchClient.tsx#L186-L290)) only filter the 12–24 already-returned items by Store, Max USD (`0–500` hardcoded—useless for `\$1,200` laptops/GPUs!), and Rating. No brand filter, condition (`New` / `Refurbished` / `Used`), shoe size, PC socket, or Toman range.

### 2.3 Product Card & PDP UX ([ProductCard.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/components/kit/ProductCard.tsx) & [product/[store]/[id]/page.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/product/%5Bstore%5D/%5Bid%5D/page.tsx))
1. **Inverted Currency Hierarchy:** `PriceTag` renders `\$143.99` in bold display font and `≈ 42,317,221 Toman · 423,172,211 IRR` in tiny muted Latin monospace. Iranian shoppers evaluate affordability in **Tomans (تومان)** with Persian digits (`۴۲,۳۱۷,۰۰۰ تومان`)—and never need raw Rials (`IRR`) cluttering every card!
2. **Badge Overload:** Cards display up to 5 technical overlays simultaneously (`01`, `81% MATCH`, `×2 MERGED`, `SIM`, `ASIN B0828BJGD2`) while missing commercial essentials: **Discount % badge**, **Free/Fast Hub Consolidation**, **Color/Size count**, and **Quick View**.
3. **Single-Image, Variant-Blind PDP:** The PDP ([page.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/product/%5Bstore%5D/%5Bid%5D/page.tsx#L99-L104)) only stores and renders **1 square image**, **0 variant selectors** (impossible to buy Shoes in size `42.5` or an iPhone in `256GB Natural Titanium`), and falls back to metadata filler (`First seen: 11/27/2026`, `SEEN ×2`) when `specsJson` is empty.

### 2.4 Mobile "App-Feel" Gap ([SiteHeader.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/components/kit/SiteHeader.tsx))
1. **No Bottom Navigation Bar:** Native commerce apps (Digikala, Amazon, Trendyol, ShopQue) anchor thumb navigation at the bottom (`Home · Categories · Smart Search/Link · Cart · Account`). Currently, KARWAN uses a top-right hamburger that pushes content down.
2. **No Native Sheets / Drawers / Gestures:** Mobile users on `/search` must scroll past a stacked sidebar filter block instead of opening a crisp slide-up filter sheet (`vaul`).
3. **No Sticky PDP CTA Bar:** On mobile PDPs, scrolling down to read specs or the landed-cost breakdown hides the `Add to Cart` button and landed Toman total.

---

## 3. Full-Stack & Engineering Audit

### 3.1 Installed-but-Unused UI Infrastructure ([package.json](file:///Users/avdima/Downloads/karwan-storefront-template/package.json))
Remarkably, `package.json` already ships with top-tier libraries that are **zero-percent utilized** in `src/`:
- `cmdk` (`^1.1.1`) → Ready for **Instant Predictive Search & URL Unfurl Command Bar**.
- `vaul` (`^1.1.2`) → Ready for **App-Like Mobile Bottom Drawers** (Filters, Quick-View, Size Guide, Landed Breakdown).
- `framer-motion` (`^12.23.2`) → Ready for **Shared-Element Layout Animations, Micro-interactions & Hero Transitions**.
- `embla-carousel-react` (`^8.6.0`) → Ready for **Touch-Physics Hero Sliders, Product Galleries & Category Story Rails** (currently bypassed in favor of basic `el.scrollBy`).
- `@tanstack/react-query` (`^5.82.0`) → Ready for **Debounced Instant Search Caching & Optimistic UI**.
- `next-intl` (`^4.3.4`) & `next-auth` (`^4.24.11`) → Installed, ready for **Proper FA/EN RTL Routing** and **Phone OTP Session Auth**.

### 3.2 Data, Scraper & Pricing Bottlenecks
1. **Missing Marketplace Adapters:** Only Amazon, eBay, and AliExpress exist. **Alibaba** (B2B/tier-pricing/MOQ/supplier rating) and vertical sources (e.g., **StockX/GOAT/Zappos** signals for authentic shoes, **Newegg/B&H** for PC parts) are not modeled in `StoreId`.
2. **Uncached Collection SSR:** [collections/[slug]/page.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/collections/%5Bslug%5D/page.tsx#L31) executes `runSmartSearch()` live on every request (`export const dynamic = "force-dynamic"`), causing 2–5s TTFB and risking upstream IP rate-limits.
3. **Flat Percentage Shipping Distortion ([landed.ts](file:///Users/avdima/Downloads/karwan-storefront-template/src/lib/landed.ts)):**
   - Currently `shipping = max(5, item * 0.08)`.
   - A `\$1,500` MacBook Air (1.2 kg) gets charged `\$120` shipping, while a `\$60` steel PC tower case (9 kg) gets charged `\$5` shipping—causing massive margin loss on heavy items and overpricing compact electronics! Air freight to Iran is **weight & volumetric-weight driven (`$/kg` by category)** plus **customs tariff tier + mobile IMEI registry fee**.
4. **Render-Blocking Font Links ([layout.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/app/layout.tsx#L43-L50)):** Fonts are loaded via external `<link>` tags to `googleapis` and `jsdelivr` (often throttled or high-latency on Iranian ISPs!) instead of self-hosted `next/font/local` (`Vazirmatn` variable + `Plus Jakarta Sans` / `Geist`).
