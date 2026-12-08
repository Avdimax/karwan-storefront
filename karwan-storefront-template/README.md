# KARWAN — Cross-Border Storefront Template

**One search. Three world stores.** A production-grade storefront template for a
cross-border shopping aggregator targeting Iran (Malltina-class), implementing the
R&D blueprint of documents 01–05: smart search across Amazon / eBay / AliExpress,
dual USD–IRR pricing, landed-cost transparency, Persian translations, and a full
commerce flow (cart → checkout → orders → tracking).

> UI/UX style: **Vortek – Futuristic Tech & VR Website** (monochrome futuristic,
> giant display typography, thin borders, star glyphs, marquee ticker), fused with
> a **gold accent** (`#C9A24B`) from the client brand assets. Rebrand in one file:
> `src/lib/site.ts` + `src/app/globals.css` tokens.

---

## 1. Quick start

```bash
# prerequisites: bun (or node 20+) — the project ships with a lockfile for bun
bun install

# database (PostgreSQL via Prisma) — see "Database" below
cp .env.example .env     # then set DATABASE_URL
bun run db:generate
bun run db:migrate       # create/upgrade the schema from prisma/migrations

# seed the journal articles
bun scripts/seed.ts

# production build, run locally (standalone server; see "Deploy")
npm run build
npm run start            # node .next/standalone/server.js, http://localhost:3000

# development
bun run dev
```

The legacy SQLite file `db/custom.db` (journal articles, a warm `ProductCache`, FX
snapshots, search telemetry) is kept as a backup; load it into Postgres with
`npm run db:import-sqlite` (see "Database"). First page-load fetches live carousels.

## Database

KARWAN uses **PostgreSQL 17** through Prisma. `DATABASE_URL` must be a
`postgresql://` URL (the app validates this at startup).

**Local Postgres, option A: Homebrew**

```bash
brew install postgresql@17 && brew services start postgresql@17
createdb karwan_dev
# .env: DATABASE_URL="postgresql://<your-os-user>@localhost:5432/karwan_dev?schema=public"
```

**Option B: Docker** (`docker-compose.yml`: postgres:17, named volume, healthcheck)

```bash
docker compose up -d db
# .env: DATABASE_URL="postgresql://karwan:karwan@localhost:5432/karwan?schema=public"
```

**Migrations** (committed in `prisma/migrations/`)

```bash
npm run db:migrate    # dev: create a new migration after editing schema.prisma and apply it
npm run db:deploy     # CI / production: apply pending migrations only (prisma migrate deploy)
npm run db:generate   # regenerate the Prisma client
```

**Import the old SQLite data** (idempotent upserts, ids preserved, sequences reset,
row counts compared; needs the `sqlite3` CLI; the SQLite file is opened read-only):

```bash
npm run db:deploy
npm run db:import-sqlite                 # reads db/custom.db
npm run db:import-sqlite -- path/to.db   # or another file
```

**E2E tests** use a separate database that is wiped on every run: `E2E_DATABASE_URL`
(default: `karwan_e2e` on the same server as `DATABASE_URL`). The name must contain
`e2e`, otherwise the runner refuses to start. The run creates the database if missing,
recreates the schema, runs `prisma migrate deploy` and seeds fixtures.

Note: Postgres `contains` filters are case-sensitive; use `mode: "insensitive"`
for user-facing search (already done in `/api/search/suggest` and admin orders).

### Enable live eBay results

eBay uses its official Browse API. Add production `EBAY_CLIENT_ID` and
`EBAY_CLIENT_SECRET` from an eBay Developer Program application to `.env`, then
restart the server. eBay requires an Application access token for Browse API
calls, and production use of the Buy APIs may require eBay partner approval.
Without production access, eBay returns clearly marked simulated listings; the
public search page responds with HTTP 403 from this server. Set the same
variables in the hosting provider's server-side environment for a deployed site.

## 2. What's inside

```
├─ src/app                     # Next.js 16 App Router — 16 storefront routes + 6 API routes
│  ├─ page.tsx                 # Home (server component, direct engine access)
│  ├─ search/                  # Smart-search results (URL-stateful, filter rail, engine receipt)
│  ├─ product/[store]/[id]/    # Dynamic PDP: dual price, landed table, Persian description
│  ├─ collections/[slug]/      # Curated smart-search queries
│  ├─ stores/                  # Store status matrix + live rails
│  ├─ deals/                   # Price-cap searches (under $25/$50/$100/$250)
│  ├─ cart · checkout · account · track
│  ├─ journal · faq · about · contact · legal · not-found
│  └─ api/                     # search · carousel · fx · orders · orders/[code] · contact
├─ src/components/kit          # The design system (header, footer, ticker, cards, rails…)
├─ src/components/storefront/  # shared.ts — types + store metadata + formatters
├─ src/lib
│  ├─ catalog/                 # ★ the smart-search engine (see §3)
│  ├─ pdp.ts                   # ProductCache upsert/read + Persian description (LLM, cached)
│  ├─ landed.ts                # landed-cost model (configurable constants)
│  ├─ cart-store.ts            # zustand cart (localStorage-persisted)
│  ├─ site.ts                  # ★ brand, nav, collections, FAQ — single rebrand file
│  └─ wishlist.ts              # localStorage wishlist
├─ prisma/schema.prisma        # 9 models (see §4)
├─ db/custom.db                # legacy SQLite backup (import with db:import-sqlite)
├─ scripts/seed.ts             # journal seeder
└─ docs/
   ├─ INFORMATION-ARCHITECTURE.md   # every page/tab/element, with reasoning
   ├─ DESIGN-SYSTEM.md              # tokens, typography, components, template mapping
   └─ screenshots/                  # rendered evidence of every key page
```

## 3. The smart-search engine (`src/lib/catalog/`)

Fully implemented server-side pipeline — **not a mock**:

```
classify → normalize → fan-out ×3 → dedup → rank → translate → dual-currency → log
```

- **classify** — keyword vs URL (Amazon `?k=`/ASIN, eBay `_nkw`, AliExpress slug),
  Persian detection, price intents ("under 30", "زیر ۵۰", Toman-sized numbers).
- **normalize** — fa→en shopping lexicon (`lexicon.ts`, 150+ entries), Persian digit
  folding, brand & category detection.
- **fan-out** — three adapters behind one contract (`StoreAdapter`); Amazon &
  AliExpress fetch **live** through the offshore worker path, eBay serves the
  best-known dataset (Browse API-ready); adapters never throw (LIVE/SIM/ERROR modes).
- **dedup** — token-signature merge of cross-store duplicates (cheapest kept).
- **rank** — relevance 45% · rating 25% · reviews 15% · price competitiveness 15%.
- **translate** — Persian titles via z-ai LLM, batched, **cached permanently**
  (TranslationCache), dictionary fallback.
- **dual-currency** — USD→IRR at the live TGJU free-market snapshot (er-api backup).
- **log** — every run persisted to SearchLog (visible in the engine receipt UI).

Public behavior of each run: raw count → unique count → merged duplicates →
per-store mode/latency → FX snapshot → translation stats → total ms.

## 4. Data model (Prisma + PostgreSQL)

| Model | Purpose |
|---|---|
| `SearchLog` | per-run telemetry of the engine |
| `TranslationCache` | permanent Persian title cache (hash-keyed) |
| `FxRate` | USD→IRR snapshots (TGJU / er-api) |
| `CarouselCache` | per-store rail payloads (15-min TTL, hourly query rotation) |
| `ProductCache` | unified product store powering the PDP (upserted on every fetch) |
| `Order` | checkout rows with frozen FX, `KRW-` tracking codes, status flow |
| `Article` | journal buying guides |
| `ContactMessage` | contact inbox |
| `NewsletterSubscriber` | newsletter opt-ins |

The schema targets PostgreSQL (`String` maps to `text`, `Float` to `double precision`,
`DateTime` to `timestamp(3)` in UTC).

## 5. Landed-cost model (`src/lib/landed.ts`)

```
landed = item
       + international shipping   (8% of item, min $5 — air freight)
       + customs & clearance      (15% of item + shipping)
       + service fee              (7% of item, min $2)
```

Rendered line-by-line on every PDP and frozen at checkout (rate stored on the
`Order` row). Tune the four constants in one file when trade terms change.

## 6. API surface

| Endpoint | Method | Description |
|---|---|---|
| `/api/search` | POST | full smart-search run (query, limit, store filter) |
| `/api/carousel?store=` | GET | per-store trending rail (TTL-cached, `refresh=1` forces) |
| `/api/fx` | GET | live USD→IRR snapshot |
| `/api/orders` | POST / GET | create order / list by email |
| `/api/orders/[code]` | GET | track a `KRW-` order (status stages) |
| `/api/contact` | POST | contact message or `newsletter: true` opt-in |
| `/api/evidence` | GET | DB counters (searches, translations, cached products…); needs `x-admin-token` |
| `/api/health` | GET | liveness/readiness: `200 {ok,db:"up"}` after `SELECT 1`, `503` if the DB is down |

## 7. Rebranding in one file

- Name/tagline/nav/collections/FAQ copy: `src/lib/site.ts`
- Palette, fonts, radii: `src/app/globals.css` (`:root` tokens + Google Fonts links)
- Store identities (badges/dots): `STORE_META` in `src/components/storefront/shared.ts`
- Landed-cost constants: `src/lib/landed.ts`

## 8. Notes & milestone boundaries

- Payment is ZarinPal-ready: checkout stores `PENDING_PAYMENT` + rate snapshot and
  returns the tracking code; wire the gateway redirect/verification in milestone 3.
- eBay is SIM by design until Browse API keys are provisioned (see doc 01 §Data).
- Account page is an email-lookup demo; production adds OTP auth via Kavenegar.
- All network-dependent features degrade gracefully offline (SIM + fallbacks).

## 9. Deploy

Host-agnostic: anything that runs a Docker image or a Node 22 process.

- **Go-live checklist** (hosting, domain/TLS, env vars, ZarinPal, SMS, backups, smoke test, rollback): [`docs/LAUNCH-CHECKLIST.md`](docs/LAUNCH-CHECKLIST.md)
- **Liara (liara.ir)**: [`docs/DEPLOY-LIARA.md`](docs/DEPLOY-LIARA.md) (`liara.json`, `.liaraignore`, GitHub Action `deploy-liara.yml`)
- **Image**: [`Dockerfile`](Dockerfile) (multi-stage, Next `output: "standalone"`, non-root, `HEALTHCHECK` on `/api/health`)

```bash
docker build -t karwan --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain .   # needs network (Google Fonts, npm, Prisma engines), no DB
docker run --rm -p 3000:3000 --env-file prod.env karwan                           # check env -> prisma migrate deploy -> node server.js
docker run --rm --env-file prod.env karwan migrate                                # migrations only (release step); then run with SKIP_MIGRATIONS=1
```

Every environment variable is listed and commented in [`.env.example`](.env.example); the container refuses to start in
production without `DATABASE_URL`, `AUTH_SECRET` and a real `SMS_PROVIDER` (`src/lib/check-env.mjs`).
Without Docker: `npm ci && npx prisma generate && npm run build && npm run start:prod`.
Run a single instance (the rate limiter is in-memory).
