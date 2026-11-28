# 03 — Product & Technical Specification: Predictive Search, Heroes, Collections & 3 Vertical Hubs

**Goal:** Define the concrete UX flows, UI modules, and backend contracts for KARWAN's signature features: **Zero-Latency Predictive Search**, **Product Heroes & Curated Lineup Collections**, **Alibaba + Multi-Store Merchandising**, and the three dedicated hubs (**Digital & Electronics**, **Shoes**, **Computer Parts**).

---

## 1. Smart Predictive Search & Instant URL Unfurler ("Responds Before Hitting Search")

Currently, [SearchPanel.tsx](file:///Users/avdima/Downloads/karwan-storefront-template/src/components/kit/SearchPanel.tsx) waits passively for `Enter` and then blocks for 3–8 seconds on `/search`. We replace it with a **3-Tier Reactive Omnibox** powered by `cmdk` + `@tanstack/react-query` + a new `GET /api/search/suggest` endpoint (`< 60ms` response time).

### 1.1 Behavioral Tiers as the User Interacts

#### State A: On Focus (`0 characters` typed)
- **Desktop:** Smooth floating glassmorphic popover anchored to the search bar (`max-w-4xl`).
- **Mobile:** Full-screen native-style overlay sheet with auto-focused keyboard and `Cancel / انصراف`.
- **Contents:**
  1. **Paste Link Quick-Action Banner:** *"Have an Amazon, eBay, AliExpress, or Alibaba link? Paste from clipboard (چسباندن لینک محصول)"* with 1-tap clipboard paste button.
  2. **Recent Searches & Recently Viewed Products** (horizontal mini-cards from `localStorage`).
  3. **Trending in Iran Today** (derived from `SearchLog` top queries over the last 24h: e.g., `آیفون ۱۶ پرو`, `RTX 5070`, `Nike Vomero 18`, `ایرپاد پرو ۲`).
  4. **Quick Vertical Hubs:** 4 visual pill tiles (`📱 Electronics` · `👟 Shoes` · `🖥️ PC Parts` · `📦 Alibaba Bulk`).

#### State B: Live Typing (`1+ characters`, `0ms` Local + `120ms` Debounced Server)
1. **0ms Client-Side Intent Pills (Rendered Inside Input Bar):**
   - **Persian-to-Global Live Chip:** Typing `"کفش رانینگ نایک زیر ۱۰۰ دلار"` immediately renders live chips: `[FA→EN: Nike Running Shoes]` · `[Cap: ≤ $100 / ~۶.۹M Toman]` · `[Hub: 👟 Shoes]`.
   - **Store Scope Toggle Pills:** `All Stores` · `Amazon` · `eBay` · `AliExpress` · `Alibaba`.
2. **<60ms Instant Dropdown (`GET /api/search/suggest?q=...`):**
   - **Left Column (Query & Category Completions):**
     - Lexicon + FTS5 prefix completions in both Persian & English (`"هدفون سونی"` → *Sony WH-1000XM5*, *Sony WF-1000XM5*, *Sony LinkBuds S*).
     - Direct Category/Vertical Jump (`in 📱 Digital & Electronics → Headphones`, `in 🖥️ Computer Parts → Gaming Headsets`).
     - Brand Official Collection Jump (`Explore Sony Global Collection →`).
   - **Right Column (Instant Visual Product Hits — 4 to 6 Cards):**
     - Queried directly from warm `ProductCache` (indexed via SQLite FTS5 / PostgreSQL `pg_trgm`)—**zero external scraping wait!**
     - Shows product thumbnail, Store badge (`Amazon` / `eBay`), rating, and **Landed Toman price** so users can jump **straight to the PDP** without ever hitting a search results page!
   - **Footer Action:** `"Run Live Global Search across 4 World Stores for '…' ↵"` (triggers full live fan-out when fresh scraping is desired).

#### State C: Pasted Product URL (`https://www.amazon.com/dp/...`, `ebay.com/itm/...`, `alibaba.com/...`)
- The instant a URL is pasted (detected via regex in `0ms`), the dropdown transforms into a **Live Link Unfurl Card** (`POST /api/search/unfurl`):
  - Displays skeleton → within ~800ms shows exact product photo, title, Persian translation, store rating, available size/color variants, and **Exact Landed Toman Price** with two immediate buttons: **`View Full Product & Landed Breakdown`** or **`+ Add Directly to Cart`**.

---

## 2. Specific Product Heroes & Curated Lineup Collections

### 2.1 Multi-Slot Product Hero System
Instead of a text-only banner, the Homepage and each Vertical Hub use a **Modular Bento Hero Stage** (inspired by *Medagang* + *Electronic Store App*):
- **Primary Hero Carousel (`Embla` with autoplay + touch physics, 65% desktop width):**
  - Curated flagship product spotlights with transparent PNG/WebP studio cutouts floating over rich gradient/obsidian backdrops:
    - *Slide 1:* **Sony WH-1000XM5 / Apple AirPods Max** — *"Direct from Amazon US · Delivered in Tehran in 9 Days"* + floating interactive price tag (`\$298 → ~۲۰,۸۰۰,۰۰۰ تومان تحویل نهایی`).
    - *Slide 2:* **NVIDIA GeForce RTX 50-Series & AM5 Builders Drop** — *"Compare Amazon, eBay & Newegg-grade Sellers"*.
    - *Slide 3:* **100% Authentic Global Sneakers** — *"Nike, New Balance & ASICS with eBay Authenticity Guarantee"*.
    - *Slide 4:* **Alibaba Factory-Direct Hub** — *"Import Bulk & Commercial Lots with Sea/Air Cargo Calculation"*.
- **Right-Side Bento Stack (35% desktop width, horizontal swipe on mobile):**
  - **Top Bento:** *"Flash Global Drop of the Day"* (live countdown + % off Amazon list price).
  - **Bottom Bento:** *"Paste Any Global Link"* interactive mini-widget + Live TGJU USD/Toman rate lock badge.

### 2.2 Curated Product-Line Collections (Replacing Raw Query Boxes)
Upgrade `COLLECTIONS` from hardcoded single-keyword strings in `site.ts` into a **Database-Backed `CuratedCollection` Merchandising Engine**:
- **Examples of Specific Product-Line Collections:**
  - *Apple Ecosystem Hub* (`iPhone 16 Series · MagSafe · Watch Ultra · MacBook M4`)
  - *Audiophile & ANC Flagships* (`Bose · Sennheiser · Sony · Anker Soundcore`)
  - *Sneakerhead Icons* (`New Balance 9060 & 1906R · Nike Vomero · Adidas Samba · Salomon XT-6`)
  - *Next-Gen 4K PC Build* (`RTX 5080/5070 · Ryzen 7 9800X3D · Gen5 NVMe · OLED Monitors`)
  - *Smart Home & Dyson Care* (`Roborock · Dyson V15 · Philips Hue · Nespresso`)
  - *Alibaba Small-Business Starters* (`MOQ 5–50 Packaging, Cafe Gear, Phone Accessories`)
- **Collection Page UX:**
  - Dedicated Hero Banner with product-line photography + Persian editorial guide.
  - Sub-lineup filter pills (e.g., inside *Apple Ecosystem*: `All · iPhones · AirPods · MacBooks · Accessories`).
  - Pre-warmed & price-verified items (`priceUsd != null`, zero `SIM` placeholders)—refreshed in the background via cron/worker rather than making users wait 4 seconds on click!

---

## 3. Easy Category Architecture (Desktop + Mobile)

1. **Visual Category Story Bar (Homepage & Mobile Top):**
   - 10–12 circular studio-lit product thumbnails (*ShopQue* pattern) for 1-tap visual entry.
2. **Desktop Multi-Column Mega-Menu:**
   - Hovering/clicking **`دسته‌بندی کالاها / Categories`** opens a structured 3-pane mega-menu:
     - *Pane 1:* Major Departments (Electronics, Shoes & Apparel, PC Hardware, Home & Kitchen, Beauty & Health, Sports & Outdoor, Alibaba B2B).
     - *Pane 2:* Sub-categories + Price Tiers (`Under \$50`, `Under \$150`, `Flagship`).
     - *Pane 3:* Featured Brands & Hero Promo Card for that department.
3. **Mobile Dedicated `Categories` Tab (Bottom Dock Tab #2):**
   - Native split-screen app view: sticky vertical icon rail on the right (RTL start) + scrollable visual sub-category & brand grid on the left—zero page reloads.

---

## 4. The Three Dedicated Vertical Hubs

Each vertical lives at `/hub/[vertical]` with its own tailored theme accent, hero, domain-specific filters, specialized Product Card metadata, and custom landed-cost rules:

### 4.1 📱 Dedicated Hub 1: Digital & Electronics (`/hub/electronics`)
- **Visual Direction:** *Medagang* Obsidian + Electric Cyan/Gold accents, high-contrast studio hardware photography, bento sub-department grid (`Smartphones`, `ANC Audio`, `Wearables`, `Tablets & E-Readers`, `Cameras & Drones`, ` handheld Consoles`).
- **Domain-Specific UX Innovations for Iran:**
  1. **Mobile Gomrok / IMEI Registry Calculator (`هزینه رجیستری همتا`):** On smartphones & cellular tablets, automatically compute and display the **Passenger/Commercial IMEI Registration Fee** alongside customs & air freight so buyers know the *true* activated cost in Iran!
  2. **Battery & Air-Freight Compliance Badge:** Green `✈ Safe Lithium (<100Wh)` badge on phones/laptops vs `🚢 Cargo Route Required (>100Wh)` on large power stations.
  3. **Condition Triangulation Toggle:** Instant filter for `Brand New (Amazon/AliExpress)` vs `Amazon Renewed / eBay Certified Refurbished` (huge money-saver for Iranians buying flagship phones/laptops at 25–40% off!).
  4. **Side-by-Side Spec Comparator:** Compare up to 3 devices (e.g., *AirPods Pro 2* vs *Sony WF-1000XM5* vs *Galaxy Buds 3 Pro*) with landed Toman prices across stores.

### 4.2 👟 Dedicated Hub 2: Shoes & Global Footwear (`/hub/shoes`)
- **Visual Direction:** *ShopQue* + *SNKRS / StockX* high-fashion editorial aesthetic—warm bone backdrop, `4:5` portrait product cards, clean sneaker silhouettes, bold brand tabs (`Nike · Jordan · New Balance · Adidas · ASICS · Hoka · Salomon · On Running`).
- **Domain-Specific UX Innovations for Iran:**
  1. **Smart Iran Foot-Size Converter & Lock (`سایز من`):**
     - Iranians use **EU sizes (`40–46`)**, whereas Amazon US & eBay US list **US Men's / US Women's** sizes!
     - Persistent **"My Size Bar"** at the top of `/hub/shoes`: User selects `Men / Women / Kids` + `EU Size (e.g., 42.5)` or `Foot Length in CM (27.0 cm)` → automatically maps to `US 9` / `UK 8` and filters listings + highlights exact size price on the PDP!
  2. **Colorway Swatch Strip on Cards:** Hovering/tapping color dots on a shoe card previews different colorways (since Amazon/StockX shoe prices vary dramatically by size and colorway!).
  3. **Authenticity & Box-less Shipping Saver:**
     - Highlight `✓ eBay Authenticity Guarantee` & `✓ Official Brand Store on Amazon`.
     - **Shipping Option on PDP:** *"Ship in Original Shoebox (`~1.4 kg`)"* vs *"Eco Protective Wrap — No Outer Box (`~0.85 kg`, Save ~\$8 / ۵۵۰,۰۰۰ تومان on Air Freight)"*—a beloved real-world feature among Iranian sneaker importers!

### 4.3 🖥️ Dedicated Hub 3: Computer Parts & PC Hardware (`/hub/pc-parts`)
- **Visual Direction:** *Medagang* Carbon-Matte Dark Mode + Silicon Lime/Gold accents, crisp component cutouts, technical spec clarity (`Geist` + `Geist Mono` for clock speeds, VRAM, and sockets).
- **Component Taxonomy:** `Graphics Cards (GPU)` · `Processors (CPU)` · `Motherboards` · `Memory (DDR4/DDR5)` · `NVMe SSDs` · `Cooling & PSU` · `Gaming Monitors & Mice/Keyboards`.
- **Domain-Specific UX Innovations for Iran:**
  1. **Technical Attribute Filter Chips:** Filter immediately by Socket (`AM5`, `AM4`, `LGA1851`, `LGA1700`), VRAM (`12GB`, `16GB`, `24GB+`), Memory (`DDR5-6000`), Form Factor (`ATX`, `mATX`, `ITX`).
  2. **Spec-Dense Hardware Product Cards:** Automatically extract and render key specs as clean pills right on the card (`16GB GDDR7` · `PCIe 5.0` · `3-Fan`) instead of burying them in 200-character Amazon titles.
  3. **"PC Build Consolidation Tray" (Multi-Item Hub Saver):**
     - Sticky bottom/side mini-builder tray: Add a `CPU` (from AliExpress tray deal) + `GPU` (from Amazon US) + `RAM/SSD` (from eBay) into one consolidated shipment from KARWAN's offshore hub—automatically calculating **combined parcel weight savings** + **compatibility check badge** (`✓ Ryzen 7 9800X3D matches B650 AM5 + DDR5`).
  4. **Fragile Hardware Protection Option:** Optional extra-foam + anti-static hub repacking toggle for GPUs, motherboards, and monitors.
