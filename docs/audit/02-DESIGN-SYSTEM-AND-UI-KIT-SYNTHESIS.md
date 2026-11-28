# 02 — Design System v2 & Reference UI Kit Synthesis

**Goal:** Elevate KARWAN from a stark monochrome prototype into an **app-grade, visually magnetic cross-border brand** on both Mobile and Desktop—fusing KARWAN's signature **Obsidian & Gold (`#0A0A0B` + `#C9A24B`)** heritage with proven commercial patterns from the four referenced UI kits.

---

## 1. Synthesis of Referenced UI Kits & Wireframes

We audited every artboard, preview, typography choice, and layout module across your four reference kits to extract specific architectural patterns for KARWAN v2:

### 1.1 [Medagang — Electronic Gadget Store Website](file:///Users/avdima/Downloads/Medagang%20-%20Electronic%20Gadget%20Store%20Website)
- **Visual DNA:** Deep obsidian dark surfaces (`#0B0D0E`), dramatic **floating hardware cutouts** with subtle rim glow, clean `Geist` grotesque typography, bento-style category cards (`Audio`, `Accessory`, `Technology`, `Gear`), and high-contrast pill CTAs.
- **Patterns Adopted for KARWAN:**
  1. **Interactive Hero Product Stage:** Replace KARWAN's text-only hero with Medagang's split/center stage: dramatic cutout product hero + floating glassmorphic price callout pill (`+` hotspot showing Store, USD, and Landed Toman) + live trust counters (`150K+ Global Offers · 7–12d Express Hub`).
  2. **Bento Category Showcase:** 2×2 / 3-column dark-surface bento cards with angled 3D/cutout hardware renders and `"Explore Hub →"` pills.
  3. **Campaign & Flash-Drop Banners:** Mid-page promotional hero (`"Amazon Prime & Blackout Tech Drops"` / `"Alibaba Direct Factory Deals"`) breaking up uniform product grids.
  4. **Dedicated Digital & PC Parts Theme:** Serves as the signature visual wrapper for the **Electronics** and **Computer Parts** hubs.

### 1.2 [Electronic Store E-Commerce Mobile Apps](file:///Users/avdima/Downloads/Electronic%20Store%20E-Commerce%20Mobile%20Apps)
- **Visual DNA:** `Rethink Sans`, high-contrast dark splash/hero (`"Feel Every Beat"`), rounded pill search bar with integrated filter/scanner trigger, horizontal category filter pills (`All · Headphone · Speaker · Gaming`), promo banner carousel with dot indicators, and a **floating dark pill bottom tab bar**.
- **Patterns Adopted for KARWAN:**
  1. **Floating Mobile Bottom Dock:** Persistent 5-tab mobile app bar (`خانه Home` · `دسته‌بندی Categories` · `جست‌وجو/لینک Smart Search` · `سبد Cart` · `حساب Profile`) with backdrop blur and gold active indicator.
  2. **Horizontal Sub-Category Pill Strip:** Instant zero-reload tab switching inside every collection and vertical hub.
  3. **Mobile PDP Color Swatch + Stepper Row:** Compact, thumb-friendly variant & quantity bar directly above sticky checkout action.

### 1.3 [Shope (ShopQue) — High Fidelity Wireframe Marketplace UI Kit](file:///Users/avdima/Downloads/Shope%20-%20High%20Fidelity%20Wireframe%20Marketplace%20UI%20Kit)
- **Visual DNA:** `Plus Jakarta Sans`, 8 complete mobile marketplace screens (`On Boarding`, `Home`, `Product Recommendation`, `Detail`, `Cart`, `Reviews`, `Write Review`, `Profile`).
- **Patterns Adopted for KARWAN:**
  1. **Circular Visual Category Rail (`Home` artboard):** Replace text links with circular product-photo story bubbles (`Phones`, `Sneakers`, `GPUs`, `Audio`, `Watches`, `Alibaba Wholesale`, `Under 3M Toman`).
  2. **Size & Variant Matrix (`Detail` artboard):** Pill-based size selector (`S/M/L` adapted to `EU 38–46 / US 6–13` for the **Shoes Hub** and `256GB / 512GB / 1TB` for **Electronics**).
  3. **Verified Import Reviews & Photo Grid (`Reviews` artboard):** Customer parcel-arrival photos in Iran + rating breakdown—solving cross-border trust better than any copy.
  4. **App-Style Profile & Wallet Hub (`Profile` artboard):** Clean grouped settings list (`My Orders`, `Toman Wallet / Refund Credit`, `Saved Addresses in Iran`, `Tracked Links / Price Alerts`).

### 1.4 [PanoplyStore — High Fidelity Wireframe UI UX Kit](file:///Users/avdima/Downloads/High%20Fidelity%20Wireframe%20UI%20UX%20Kit%20by%20PanoplyStore)
- **Visual DNA:** 24 modular widget screens featuring **micro-charts / sparklines**, **clean financial summary cards**, **interactive range sliders**, and **stepped status timelines**.
- **Patterns Adopted for KARWAN:**
  1. **Live FX & Price-History Sparkline Widget:** Show 30-day USD/Toman trend + Amazon price-drop indicator right on the PDP so Iranian buyers know *when* to lock in their rate.
  2. **Interactive Landed-Cost & Weight Slider Card:** Let shoppers toggle shipping speed (*Express Air 7–10d* vs *Economy Cargo 18–25d*) and see the Toman total update live.
  3. **Visual 5-Stage Parcel Flight Card:** App-widget tracking card (`Purchased on Amazon US` → `Arrived at Frankfurt/Dubai Hub` → `Consolidated & Inspected` → `Iran Customs Cleared` → `Out for Delivery in Tehran`).

---

## 2. Design System v2: "Karwan Luxe-App"

### 2.1 RTL-First Bilingual Architecture
Iranian users are the primary audience. Even when browsing international English product models (`Sony WH-1000XM5`, `RTX 5070 Ti`), the **chrome, navigation, pricing, trust badges, filters, and hierarchy must feel natively Persian (`dir="rtl"`)**, with effortless Latin model-code embedding (`dir="ltr"` inline spans):
- **Self-Hosted Font Stack (Zero CDN Blocking in Iran):**
  - **Persian UI & Display:** `Vazirmatn` (Variable `wght 300..900`, `font-feature-settings: "ss01"` for crisp Persian numerals `۰۱۲۳۴۵۶۷۸۹` in Toman prices, ratings, and delivery days).
  - **Latin Product Models & Tech Specs:** `Plus Jakarta Sans` (from *ShopQue*) or `Geist` (from *Medagang*)—warmer, more commercial, and more legible at small sizes than `Space Grotesk`.
  - **Technical / SKU / Socket Codes Only:** `Geist Mono` / `JetBrains Mono` (strictly reserved for ASINs, PC sockets like `LGA1700`, and tracking codes—removed from primary navigation and section headers).

### 2.2 Multi-Vertical Color Token System
Retain KARWAN's signature **Obsidian + Warm Paper + Caravan Gold** core, while introducing **Vertical Accent Tokens** so each dedicated hub feels distinct yet unmistakably part of one brand:

| Surface / Vertical | Primary Surface | Accent Token | Mood & Inspiration |
| :--- | :--- | :--- | :--- |
| **Core Hub (Home / Global)** | Warm Alabaster `#F6F6F4` & Obsidian `#0A0B0D` | **Caravan Gold** `#C9A24B` | Luxury international concierge + duty-free hub |
| **Digital & Electronics Hub** | Deep Graphite `#0D1015` + Crisp White Cards | **Electric Emerald / Cyan** `#2EE59D` / `#38BDF8` | *Medagang* + *Electronic Store App* precision |
| **Shoes & Sneaker Hub** | Editorial Bone `#F8F7F4` + High-Contrast Ink `#111111` | **Volt / Terracotta** `#FF5A36` | *ShopQue* + *StockX / Nike SNKRS* editorial |
| **Computer Parts Hub** | Carbon Matte `#090A0F` + Steel Border `#1E2230` | **Silicon Amber / Neon Lime** `#A3E635` | *Medagang* dark hardware + *PCPartPicker* clarity |

### 2.3 Marketplace Identity Badges (Upgraded from Tiny Dots)
Instead of monochrome text with a 6px dot, give each international source an unmistakable **Store Pill** with official-feeling brand color tint, origin flag/hub icon, and delivery estimate:
- **Amazon** (`US / AE / DE`): Warm Amber `#FF9900` tint · *Prime Hub Eligible · 7–12d*
- **eBay** (`US / UK`): Vivid Blue/Red `#0064D2` tint · *Refurbished & Authenticity Guaranteed*
- **AliExpress** (`CN Global`): Coral Red `#FF4747` tint · *Direct Factory Value · 12–18d*
- **Alibaba** (`CN Wholesale`): Industrial Orange `#FF6A00` tint · *Tiered Bulk & MOQ Pricing · Cargo/Air*

---

## 3. Core Component Kit v2 (Replacing Prototype Cards)

### 3.1 `ProductCard v2` (Commercial Conversion Architecture)
Remove developer clutter (`81% MATCH`, `SIM`, `ASIN` on front) and structure every card for instant scanning on 2-column mobile grids and 4/5-column desktop grids:
1. **Top Media Zone (`aspect-[4/5]` for Shoes/Fashion, `aspect-square` for Tech):**
   - Clean white/subtle-grey normalized backdrop (`mix-blend-multiply` on white product cutouts so Amazon/eBay white-background photos blend seamlessly!).
   - Hover/Swipe **2nd & 3rd image scrub** (using `embla-carousel` dots on mobile).
   - Top-right: **Wishlist Heart** + **Quick-Compare / Quick-View Sheet trigger**.
   - Top-left: **Store Pill** (`Amazon`, `eBay`, `Alibaba`) + **Discount % Badge** (if list price > sale price).
2. **Variant Preview Strip:**
   - Shoes: Mini colorway thumbnails or `EU 40 · 41 · 42 · 43 · 44` availability hint.
   - PC Parts: Spec chips (`16GB GDDR7` · `AM5`).
   - Alibaba: `MOQ: 2 pcs` + volume price range.
3. **Bilingual Title Hierarchy:**
   - Primary (2 lines): Clean Persian product title (`هدفون بی‌سیم سونی WH-1000XM5 با حذف نویز`) with preserved Latin model number.
   - Secondary (1 line, muted): Original English title / Brand pill.
4. **Iran-First Price Block:**
   - **Primary Price:** **Landed Toman Estimate** (`۱۸,۴۵۰,۰۰۰ تومان` — *"تحویل درب منزل"* / Doorstep Total) OR clear toggle between *Source Price* and *All-In Landed Price*.
   - **Secondary Reference:** `\$143.99` source price + `★ 4.8 (5.5k)`.
   - **Action:** Instant `+` Add / Select Options Drawer (`vaul` bottom sheet if size/color required).

### 3.2 App-Like Navigation & Layout Shell
- **Desktop:**
  1. Top utility micro-bar: Live USD/Toman rate + sparkline indicator, Shipping Calculator modal, Order Tracker, FA/EN switch.
  2. Sticky Main Header: Brand Wordmark + **All Categories Mega-Menu Button** + **Wide Predictive Smart-Search / Paste-URL Bar (centerpiece, 50% width)** + Cart Drawer + Account/OTP.
  3. Sub-Header Hub Bar: `🔥 Today's Global Deals` · `📱 Digital & Electronics` · `👟 Shoes & Sneakers` · `🖥️ Computer Parts` · `📦 Alibaba Wholesale` · `🛍️ Shop by Store`.
- **Mobile (`< 1024px`):**
  1. Compact Sticky Top Bar: Sticky Search Pill (tapping opens full-screen instant search overlay) + Live FX Pill.
  2. Native Horizontal Hub & Story Pills.
  3. **Fixed Glassmorphic Bottom Tab Bar** (`56px` + `env(safe-area-inset-bottom)`), View Transitions between routes, and `vaul` swipeable sheets for all filters, carts, and variant pickers.
