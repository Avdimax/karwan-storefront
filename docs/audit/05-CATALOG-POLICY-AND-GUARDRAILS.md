# 05 — Catalog Policy, Inclusion/Exclusion Matrix & Multi-Layer Guardrail Architecture

**Target Project:** [karwan-storefront-template](file:///Users/avdima/Downloads/Web/Drop%20Ship/karwan-storefront-template)  
**Purpose:** Define KARWAN's strict **Allowlist-First Product Scope**, **Legal & Logistics Exclusion Lists**, **False-Positive Disambiguation Rules**, and **5-Checkpoint Engineering Guardrails** so Iranian shoppers only discover, view, and order compliant, high-demand, air-shippable product lines.

---

## 1. Strategic Principle: Allowlist-First ("Curated Walled Garden")

Trying to police every possible item on Amazon, eBay, AliExpress, and Alibaba with a simple blocklist fails in two ways:
1. **Legal & Regulatory Leakage:** Pasted URLs, Persian slang/Finglish, typos, and upstream sponsored ads slip past naive keyword checks.
2. **False Positives Breaking Core Sales:** A naive ban on `"gold"` or `"car"` blocks *"iPhone 16 Pro Desert Gold"*, *"850W 80+ Gold PSU"*, *"Gold-Plated HDMI Cable"*, and *"Car Phone Holder"*.

Therefore, KARWAN operates on a **4-Tier Policy Model**:
- **Tier 1 (`ALLOW`):** Core focused verticals — auto-approved, featured on Home, Collections, and Vertical Hubs.
- **Tier 2 (`ALLOW_WITH_NOTICE`):** Shipped under specific rules (e.g., mobile IMEI registry fee notice, `<100Wh` battery badge, special cargo quote over weight/value thresholds).
- **Tier 3 (`SOFT_EXCLUDE` — Commercial/Logistics Out-of-Scope):** Legal items we choose **not** to import (oversized furniture, cars, heavy appliances, perishables). Shown a polite Persian redirect to supported hubs.
- **Tier 4 (`HARD_EXCLUDE` — Zero-Tolerance Legal, Customs & Cultural Block):** Strictly prohibited under Iranian law, customs regulations, IATA air-freight safety, or platform policy. Hard-blocked before upstream scraping, DB caching, translation, or checkout.

---

## 2. Extensive Inclusion List (What KARWAN Actively Supports)

### 2.1 Tier 1 — Core Focused Verticals (`ALLOW`)

| Vertical Hub | Included Sub-Categories | Typical Weight / Value Envelope |
| :--- | :--- | :--- |
| **1. Digital Electronics** | Audio (ANC Headphones, TWS Earbuds, Studio Monitors, Compact Bluetooth Speakers, DAC/Amps), Tablets & E-Readers (iPad Wi-Fi, Kindle, Kobo), Action Cameras & Mirrorless Cameras/Lenses (non-spy, standard consumer brands), Smart Home Compact Tech (Smart Plugs, LED Strips, Compact Hubs, Mini Projectors), Power & Charging (GaN Wall Chargers, Cables, Hubs, Power Banks `<= 100Wh` / `<= 27,000mAh`). | `0.1 kg – 5 kg` · `\$15 – \$2,500` |
| **2. Computer Parts & PC Hardware** | GPUs (NVIDIA RTX / AMD Radeon), CPUs (AMD Ryzen / Intel Core), Motherboards (ATX/mATX/ITX), DDR4/DDR5 RAM Kits, NVMe & SATA SSDs, External SSDs, CPU Air/AIO Coolers (`<= 360mm`), Modular PSUs (`80+ Gold/Platinum`), Mechanical Keyboards, Gaming/Ergonomic Mice, Webcams, Microphones, Capture Cards, Laptops & Ultrabooks, Compact Monitors (`<= 27"` air; `28"–32"` special pack). | `0.1 kg – 8 kg` · `\$25 – \$3,000` |
| **3. Shoes & Authentic Footwear** | Running Shoes, Lifestyle Sneakers, Basketball Sneakers, Trail & Hiking Shoes, Casual Leather/Suede Shoes, Winter/Outdoor Boots (Nike, Jordan, New Balance, Adidas, ASICS, Hoka, Salomon, On Running, Timberland, Converse, Vans). | `0.6 kg – 2.2 kg` · `\$40 – \$600` |
| **4. Watches & Wearables** | Smartwatches (Apple Watch, Galaxy Watch, Garmin, Huawei, Amazfit), Fitness Trackers & Smart Rings, Quartz & Automatic Wristwatches in **Stainless Steel, Titanium, Resin, Ceramic, or Gold-Tone/PVD Plating** (Seiko, Tissot, Casio, G-Shock, Citizen, Orient, Hamilton), Watch Straps & Bands. | `0.1 kg – 0.8 kg` · `\$25 – \$1,500` |
| **5. Gaming & Interactive Tech** | Consoles (PS5, Xbox, Nintendo Switch, Steam Deck, ROG Ally), Controllers (DualSense, Xbox, 8BitDo), VR Headsets (Meta Quest), Gaming Headsets, Racing Wheels (compact), Desk Mats & Accessories. | `0.2 kg – 6 kg` · `\$25 – \$1,200` |
| **6. Compact Modern Home & Personal Care** | Compact Espresso/Coffee Makers (Nespresso Vertuo, AeroPress, Hand Grinders), Cordless Vacuums & Haircare (Dyson V15, Airwrap, Supersonic), Electric Shavers/Trimmers/Toothbrushes (Philips, Braun, Oral-B), Compact Air Purifiers. | `0.3 kg – 7 kg` · `\$30 – \$1,000` |

### 2.2 Tier 2 — Conditional Inclusion (`ALLOW_WITH_NOTICE`)

| Product Type | Condition / Guardrail Applied |
| :--- | :--- |
| **Smartphones & Cellular Tablets** | Allowed, with mandatory **Iran Hamta / IMEI Registry Notice (`هزینه رجیستری`)** and passenger/commercial customs estimate displayed before Add-to-Cart. |
| **Power Banks & Laptop Batteries (`20Wh–100Wh`)** | Allowed only under IATA Lithium-Ion limits (`<= 100Wh`); flagged with `حمل هوایی مجاز باتری`. |
| **Monitors `28"–34"` & Heavy PC Cases (`8–12 kg`)** | Allowed with mandatory **Volumetric Weight Surcharge + Fragile Repacking Notice** (or routed to Cargo Quote). |
| **High-Value Electronics/Watches (`\$1,500 – \$3,500`)** | Allowed with **Enhanced Insurance & Identity Verification** at checkout. |
| **Alibaba B2B Electronics/Accessories** | Allowed only within core included verticals, with MOQ & commercial customs clearance disclaimer. |

---

## 3. Extensive Exclusion List (What KARWAN Blocks)

### 3.1 Tier 4 — Hard Legal, Customs, Safety & Cultural Exclusions (`HARD_EXCLUDE`)

Zero tolerance: blocked at query time, adapter time, URL-unfurl time, PDP time, and checkout time.

| Exclusion Domain | Detailed Scope & Examples (EN & FA) | Reason |
| :--- | :--- | :--- |
| **1. Precious Metals, Gold Bullion & Currency** | Solid gold bars/ingots/coins (`24K`, `22K`, `18K`, `14K`, `10K` solid gold, `شمش طلا`, `سکه طلا`, `طلای ۱۸ عیار`), fine gold/platinum/bullion jewelry, loose diamonds/precious gemstones, collectible banknotes/currency, **ASIC cryptocurrency miners** (`Antminer`, `Whatsminer`, `دستگاه ماینر`). | Strict Iranian Central Bank & Customs import/export laws. |
| **2. Adult, Pornographic & NSFW Content** | Pornography, adult DVDs/magazines, sex toys (`vibrator`, `dildo`, `masturbator`, `fleshlight`, `ویبراتور`, `لوازم جنسی`), bondage/BDSM/fetish gear, explicit lingerie, sexual enhancement pills/gels/aphrodisiacs, NSFW figurines/hentai. | Strict legal & cultural prohibition; payment gateway (ZarinPal) compliance. |
| **3. Political, Ideological & Sensitive Media** | Political party/campaign merch, flags/emblems/books of politically sensitive or hostile entities, propaganda posters/apparel, religiously offensive or culturally banned media/books/symbols. | Legal & regulatory compliance in Iran. |
| **4. Weapons, Tactical, Military & Covert Surveillance** | Firearms, gun parts/magazines/holsters, airsoft/BB/pellet/paintball guns, crossbows, tactical/combat knives, daggers, brass knuckles, pepper spray, stun guns/tasers, body armor/ballistic vests, military rifle scopes, thermal/night-vision optics, **hidden spy cameras** (`spy cam`, `nanny cam`, `pen camera`, `دوربین مخفی`), audio bugs, GPS covert trackers, RF/signal jammers, lockpicking sets. | Strict national security, customs, and aviation bans. |
| **5. Restricted Telecom & Satellite Hardware** | **Starlink** kits/dishes/routers, satellite phones (`Iridium`, `Thuraya`), unlicensed high-power RF transceivers, walkie-talkies (UHF/VHF long-range), signal boosters/repeaters, IMSI catchers. | CRA (سازمان تنظیم مقررات) & Iran Customs restrictions. |
| **6. Drones & Unmanned Aerial Vehicles (Policy Decision)** | Camera drones (`DJI`, `Autel`, `FPV drones`, `کوادکوپتر دوربین‌دار`, `پهپاد`) — *Note: Iran Customs requires aviation/security permits for camera drones; recommend `HARD_EXCLUDE` (or `MANUAL_PERMIT_ONLY`) so consumers don't lose parcels at customs.* | Aviation & customs confiscation risk. |
| **7. Drugs, Controlled Substances, Alcohol & Tobacco** | Narcotics, cannabis/CBD/THC/hemp oil, kratom, psychedelic spores/kits, **alcohol & alcoholic drinks**, wine/beer brewing/distillation stills, **vapes, e-cigarettes, IQOS, hookah/nicotine liquids** (`ویپ`, `پاد`, `جوس نیکوتین`), prescription pharmaceuticals, unapproved steroids/SARMs/hormones, medical diagnostic/surgical devices. | Ministry of Health, customs, and legal bans. |
| **8. Gambling & Counterfeit / Pirated Goods** | Casino chips, slot machines, roulette tables, marked/gambling decks, tarot/occult paraphernalia, counterfeit/replica luxury items (`AAA replica`, `1:1 copy`, `های‌کپی`), console modchips/pirated software keys. | Legal & IP compliance. |
| **9. IATA Dangerous Goods & Hazardous Materials** | Loose lithium-ion cells (`18650`, `21700` packs), power stations `> 100Wh` (e.g., `EcoFlow` / `Jackery` `500Wh+` via air), flammable liquids/aerosols/perfume bulk, fireworks/explosives, compressed gas canisters, strong acids/solvents, unshielded neodymium bulk magnets, live organisms/biological samples. | International air-freight (IATA) safety bans. |

### 3.2 Tier 3 — Commercial & Logistics Exclusions (`SOFT_EXCLUDE` / Out of Scope)

Legal products outside KARWAN's focused air-freight business model — redirected politely to our core hubs:

| Out-of-Scope Domain | Examples | Why Excluded |
| :--- | :--- | :--- |
| **Vehicles & Heavy Auto Parts** | Cars, motorcycles, e-bikes/e-scooters (heavy lithium + oversize), car engines, transmissions, bumpers, windshields, tires/rims, exhaust systems. | Freight impossibility + separate vehicle import laws. |
| **Furniture & Oversized Home** | Sofas, couches, beds, mattresses, wardrobes, dining tables, desks, office/gaming chairs (`> 15 kg` volumetric), carpets/rugs, chandeliers. | Volumetric air-freight cost exceeds item value (`3x–8x`). |
| **Large White-Goods Appliances** | Refrigerators, washing machines, dryers, dishwashers, ovens, stoves, TVs `> 43"`, split air conditioners, water heaters. | Heavy freight + breakage + voltage/warranty issues. |
| **Bulky Sports & Outdoor** | Treadmills, ellipticals, squat racks, weight plates/dumbbells, kayaks, surfboards, full-size tents/gazebos. | Extreme weight/volumetric cost. |
| **Perishables, Groceries & Living Goods** | Fresh/frozen food, snacks/candy, baby formula, pet food, live plants, seeds, soil, live animals, fresh flowers. | Spoilage, quarantine, and Ministry of Agriculture permits. |
| **Low-Margin / Unfocused Mass Goods** | Generic fast-fashion clothing, underwear, household detergents/cleaning liquids, paper/stationery bulk, heavy construction tools/cement/paint. | Dilutes KARWAN's specialized tech/shoes/watches brand positioning. |

---

## 4. False-Positive Disambiguation Matrix (Critical Engineering Detail)

Before any exclusion rule triggers, the guardrail engine evaluates **Context-Safe Overrides** so legitimate core products are **never** accidentally hidden:

| Trigger Word | Legitimate Core Product (`ALLOW` Override) | Actually Restricted (`BLOCK`) |
| :--- | :--- | :--- |
| `gold` / `طلایی` | `rose gold`, `desert gold`, `starlight gold`, `80+ gold` (PSU), `gold-plated` (HDMI/audio jack), `gold tone` (Casio/Seiko steel watch), `gold edition` (game/headphone) | `24k gold`, `18k gold`, `14k gold`, `solid gold`, `gold bullion`, `gold bar`, `gold coin`, `gold ingot`, `شمش طلا`, `سکه طلا`, `طلای ۱۸` |
| `car` / `ماشین` | `car phone holder`, `car charger`, `carplay adapter`, `dash cam` (standard), `rc toy car`, `lego car`, `racing wheel` | `used car`, `sedan`, `suv`, `car engine`, `car bumper`, `car tire`, `automotive transmission` |
| `gun` / `تفنگ` | `massage gun` (muscle recovery), `glue gun`, `heat gun` (electronics repair), `light gun` (retro gaming) | `handgun`, `airsoft gun`, `bb gun`, `pellet gun`, `stun gun`, `rifle`, `shotgun`, `pistol`, `ammo` |
| `watch` / `ساعت` | `apple watch`, `garmin`, `seiko`, `tissot`, `casio`, `g-shock`, `automatic watch` (steel/titanium/resin) | `solid 18k gold watch`, `diamond encrusted watch`, `spy camera watch`, `replica rolex` |
| `camera` / `دوربین` | `sony alpha`, `canon eos`, `nikon z`, `gopro`, `webcam`, `camera lens`, `tripod` | `spy camera`, `hidden camera`, `pinhole camera`, `nanny cam`, `pen camera`, `button camera`, `thermal rifle scope` |
| `chair` / `میز` | `desk mat`, `monitor arm`, `keyboard wrist rest`, `laptop stand` | `ergonomic chair`, `gaming chair`, `office desk`, `dining table`, `sofa`, `mattress` |
| `battery` / `باتری` | `power bank 10000mah`, `power bank 20000mah`, `anker prime 27650mah` (`99.5Wh`), `magsafe battery pack` | `18650 lithium cell bulk`, `portable power station 1000wh`, `car battery`, `ebike battery 48v` |

---

## 5. Multi-Layer Technical Guardrail Architecture (5 Checkpoints)

Every single user path into KARWAN passes through one unified policy module (`src/lib/catalog/guardrail.ts`):

```
[1] Pre-Search & Suggest Gate  ──► Blocks HARD/SOFT queries in <1ms BEFORE scraping or LLM calls
         │
         ▼
[2] Upstream Category Scoping  ──► Injects Amazon `i=` / eBay `_sacat=` + SafeSearch on adapters
         │
         ▼
[3] Post-Fetch Offer Scrubber  ──► Filters every RawOffer BEFORE ProductCache upsert & translation
         │
         ▼
[4] URL-Unfurl & PDP Gate      ──► Re-checks direct `/product/[store]/[id]` visits (returns Policy UI)
         │
         ▼
[5] Checkout Server-Side Gate  ──► `/api/orders` POST re-validates every cart item before Order creation
```

### Checkpoint Integration Map in `karwan-storefront-template`

1. **New Core Policy Module — `src/lib/catalog/guardrail.ts`:**
   - Normalizes Persian (`ي→ی`, `ك→ک`, removes ZWNJ/diacritics/tatweel, folds Persian digits), lowercases Latin, and normalizes common Finglish spellings.
   - Exports:
     - `evaluateQuery(raw: string, normalized: string): PolicyDecision`
     - `evaluateOffer(offer: { title: string; url?: string; category?: string | null; priceUsd?: number | null }): PolicyDecision`
     - `PolicyDecision = { action: "ALLOW" | "ALLOW_WITH_NOTICE" | "SOFT_EXCLUDE" | "HARD_EXCLUDE"; code: string; noticeFa?: string; messageFa?: string; suggestedHubs?: string[] }`
2. **Checkpoint 1 — `src/lib/catalog/engine.ts` (`runSmartSearch`) & future `/api/search/suggest`:**
   - Call `evaluateQuery(classified.raw, classified.normalized)` immediately after `classifyQuery()`.
   - If `HARD_EXCLUDE` or `SOFT_EXCLUDE`: return `items: []`, `blocked: decision`, **skip all 3 store adapters, skip `upsertProductCache`, skip `translateTitles`**, and log `policyAction` in `SearchLog`!
3. **Checkpoint 2 — `src/lib/catalog/adapters/{amazon,ebay,aliexpress}.ts`:**
   - When `classified.category` matches a core vertical, pass department scoping parameters (e.g., Amazon `&i=electronics`, `&i=computers`, `&i=fashion-mens-shoes`, `&i=fashion-watches`) so upstream search engines stay inside our allowed vertical!
   - Strip `sponsored: true` offers that don't match our core keywords/category.
4. **Checkpoint 3 — `src/lib/catalog/engine.ts` (Post-Fetch Scrubbing) & `src/lib/catalog/carousel.ts`:**
   - Filter `raw` offers through `evaluateOffer(o)` **before** `upsertProductCache(raw)` and `translateTitles()`.
   - Enforce price sanity bounds (e.g., drop items `> $3,500` from instant checkout or flag `ALLOW_WITH_NOTICE` for manual quote).
   - Add a `policyNoticeFa?: string` field on `UnifiedItem` so Tier 2 items (e.g., smartphones needing IMEI registry) automatically display a crisp Persian notice badge on cards & PDPs!
5. **Checkpoint 4 — `src/lib/pdp.ts` & `src/app/product/[store]/[id]/page.tsx`:**
   - Run `evaluateOffer(product)` inside `getProduct()`. If blocked, render a clean **Persian Policy Notice Screen** explaining why the item cannot be imported + 1-click links back to supported verticals (Electronics, PC Parts, Shoes, Watches).
6. **Checkpoint 5 — `src/app/api/orders/route.ts`:**
   - In `POST /api/orders`, loop over `body.items` and reject with HTTP `422 Unprocessable Entity` if any item triggers `HARD_EXCLUDE` or `SOFT_EXCLUDE`—preventing direct API bypasses!

---

## 6. Shopper-Facing UX: Making Guardrails Feel Helpful, Not Broken

| Scenario | What the User Sees (Persian UX) |
| :--- | :--- |
| **`HARD_EXCLUDE` (Legal / Customs / Adult / Gold Bullion / Weapons)** | Clean neutral Obsidian/Alabaster card: *"این کالا به دلیل محدودیت‌های قانونی یا مقررات گمرکی و حمل هوایی، در کاروان قابل سفارش نیست."* + 4 visual pill buttons to browse **دیجیتال و الکترونیک**, **قطعات کامپیوتر**, **کفش و کتونی اورجینال**, and **ساعت و پوشیدنی**. Zero alarming technical errors. |
| **`SOFT_EXCLUDE` (Cars / Furniture / Heavy Appliances / Groceries)** | Helpful scope card: *"کاروان به‌طور تخصصی روی کالاهای دیجیتال، قطعات کامپیوتر، کفش اورجینال و ساعت تمرکز دارد و اقلام سنگین یا حجیم (مانند مبلمان، خودرو و لوازم بزرگ) خارج از سرویس ارسال هوایی ماست."* + quick links to our 4 focused hubs. |
| **`ALLOW_WITH_NOTICE` (Smartphones / `28"+` Monitors / High-Value)** | Product renders normally, with an amber info pill on the PDP: e.g. *"یادآوری رجیستری: هزینه رجیستری همتا پس از ورود گوشی به‌صورت جداگانه محاسبه می‌شود"* or *"نیازمند بسته‌بندی ویژه حمل هوایی"*. |
| **Partial Upstream Scrub (e.g., 3 of 24 scraped offers filtered)** | Filtered silently without alarming the user; only clean, compliant offers are displayed, cached, and translated. |

---

## 7. Governance & Ongoing Maintenance

- **Admin Blocklist / Allowlist Config (`PolicyRule` table in Prisma — Phase 2+):** Move static rules from `guardrail.ts` into a cached DB table so operations staff can add a new banned keyword, brand, or ASIN in seconds without redeploying code.
- **Compliance Telemetry:** Track blocked query counts by `code` (without storing PII) in `SearchLog` to spot what Iranian shoppers are asking for (e.g., if thousands search for a safe adjacent vertical like *Perfumes* or *Gaming Chairs*, leadership can decide whether to open a dedicated cargo lane!).
- **Drone & Refurbished Policy Check:** Periodically review Iran Customs circulars on camera drones, Starlink/satellite gear, mobile IMEI rules, and lithium battery air-cargo thresholds.
