# Evidence — Milestone 2 (storefront template build)

Captured 2026-11-27 against the production build (`bun run build` + `bun run start`),
all routes HTTP 200, `tsc --noEmit` clean, live network features active.

## Live backend proof (curl, production server)

| Test | Result |
|---|---|
| `GET /api/fx` | `{"usdIrr":2938900,"source":"tgju (free market)"}` — **live TGJU** |
| `GET /api/carousel?store=amazon` | `mode: LIVE`, 8 items, 1022 ms (real Amazon offers) |
| `GET /api/carousel?store=aliexpress` | `mode: LIVE`, 10 items |
| `GET /api/carousel?store=ebay` | `mode: SIM` (bot-blocked; Browse-API-ready, documented) |
| `POST /api/search "airpods pro 2"` | 18 raw → 18 unique, 1902 ms, ranked + translated |
| `POST /api/orders` | `{"ok":true,"code":"KRW-TTAE7B", ...}` — real DB row |
| `POST /api/contact` | `{"ok":true,"id":1}` — real DB row |
| `GET /api/orders?email=` | returns the order with items/totals |
| UI checkout flow | filled form → review → pay → **KRW-HNMXW9** created, tracked on /track |
| PDP (dynamic) | source offer → dual price + landed table + Persian LLM description (`جاروبرقی …`) |
| ProductCache after browsing | 149 offers cached across amazon/ebay/aliexpress |

## Screenshots (docs/screenshots/)

1-home, 2-search (engine receipt + ranked grid), 3-stores (status matrix),
4-deals (price caps), 5-PDP (dual price + landed + Persian), 6-7 collections,
8-cart, 9-checkout steps 1–3, 10-order success (KRW- code), 11-track (live),
12-account (orders), 13-journal+article, 14-faq, 15-about, 16-contact,
17-legal, 18-404, 19-20 mobile + Persian search.

## Build & quality gates

- `bun run build` — 16 pages (○ static / ƒ dynamic) + 7 API routes compiled.
- `bunx tsc --noEmit` — clean (project sources).
- Visual pass: full-page renders reviewed for blank sections, broken tables,
  duplicate blocks, placeholder leftovers — none remaining.
