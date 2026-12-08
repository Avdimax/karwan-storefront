# KARWAN launch checklist

Ordered, tick-as-you-go. Host-agnostic: anything that can run a Docker image (Liara, ArvanCloud, a VPS, Kubernetes) or a plain Node 22 process.
Sections 1-3 can run in parallel with development; 4 onward is sequential.

Liara (liara.ir) users: follow [`DEPLOY-LIARA.md`](DEPLOY-LIARA.md) for the platform-specific steps.

Artifacts: `Dockerfile`, `.dockerignore`, `scripts/docker-entrypoint.sh`, `src/lib/check-env.mjs`, `.env.example` (every variable, commented), `GET /api/health`.

## 1. Owner prerequisites (business / legal)

Items for the owner to settle with their own advisers. The app does not decide any of these.

- [ ] Legal entity / business licence under which the shop operates, and the bank account that will receive settlements.
- [ ] ZarinPal merchant account approved for this domain (they will ask for the domain, business documents and usually an e-Namad trust symbol request; check their current requirements).
- [ ] e-Namad (electronic trust symbol) requested/received if ZarinPal or the host requires it; plan where the badge goes in the footer.
- [ ] Import/customs arrangement for the consolidation hub and the courier that delivers in Iran (the site promises 7-12 days and customs lines in the landed-cost table).
- [ ] Final texts for `/legal` (terms, privacy, returns/refunds, shipping and customs responsibility), `/about`, `/contact` (real phone, address, support hours), `/faq`. Current pages are template copy: replace in `src/lib/site.ts` and `src/app/legal/page.tsx`.
- [ ] Decide the landed-cost constants (`src/lib/landed.ts`: freight, customs, service fee) and who updates the USD-IRR rate policy.
- [ ] Support process: who answers `ContactMessage` rows and order questions, and how refunds are issued.
- [ ] Terms of the third-party sources you rely on reviewed (Amazon, AliExpress, eBay data use; Anthropic usage terms and availability in your hosting region).

## 2. Hosting decision

- [ ] Compare candidates on these points:
  - Latency and reachability for Iranian users (domestic host is fastest; a foreign host may be slow or filtered for some ISPs).
  - **Outbound reachability from the server** to: `www.amazon.com`, `www.aliexpress.com`, `api.ebay.com` (optional), `api.anthropic.com` (translation), `open.er-api.com` and `api.tgju.org` (FX rate), `payment.zarinpal.com`, `api.kavenegar.com` or `api.sms.ir`. Many of these treat Iranian IPs differently (blocked, captcha, or sanctions-related refusal) and some Iranian-only APIs may refuse foreign IPs. The server must reach BOTH worlds. Test with `curl -sI` from the actual host before choosing. If no single host reaches everything, plan an outbound proxy/worker for the catalog and translation calls.
  - Product images are hot-linked straight from Amazon/AliExpress CDNs by the visitor's browser (plain `<img>`, not `next/image`), so Iranian visitors must reach those CDNs themselves; consider an image proxy/cache later.
  - Can it run a Docker image, run a release command, and keep a single always-on instance (see section 12)?
- [ ] Managed PostgreSQL 17 (or 16+): automatic daily backups, point-in-time recovery if offered, TLS, private network to the app. Note the connection limit (use `connection_limit=` in `DATABASE_URL` or a pooler).
- [ ] Sizing: build needs ~2 GB RAM (do it in CI or on a bigger builder); runtime 512 MB-1 GB is a sensible start.
- [ ] Persistent disk NOT required (state is in Postgres). Optional volume on `/app/.next/cache` for image/ISR cache.

## 3. Domain and TLS

- [ ] Domain registered; DNS A/AAAA/CNAME to the host or CDN.
- [ ] TLS certificate active (host-managed or Let's Encrypt); HTTP redirects to HTTPS; `www` vs apex decided and redirected.
- [ ] Reverse proxy / platform passes `X-Forwarded-For` (client IP, **overwritten** not appended: the rate limiter trusts the first entry, so a proxy that only appends lets clients spoof it), `X-Forwarded-Host` and `X-Forwarded-Proto`, and does not buffer responses (streaming; `X-Accel-Buffering: no` for nginx).
- [ ] HTTPS works on the real domain before launch: production builds send `Strict-Transport-Security: max-age=31536000` (set in `next.config.ts`), so browsers will refuse plain http for a year after the first visit. Add `includeSubDomains` only once every subdomain serves HTTPS.
- [ ] Domain registered with ZarinPal (section 6).

## 4. Secrets and environment

Copy `.env.example` and fill in. In production set them in the host's secret store, never in the image or git. Generate secrets with `openssl rand -hex 32`.

| Variable | Needed | Secret | How to get it |
|---|---|---|---|
| `DATABASE_URL` | required | yes | From the managed Postgres. `postgresql://user:pass@host:5432/db?schema=public` (+ `&sslmode=require` if the provider needs TLS). |
| `AUTH_SECRET` | required | yes | `openssl rand -hex 32`. Rotating signs every customer out. |
| `SMS_PROVIDER` | required | no | `kavenegar` or `smsir`. `console` is refused in production. |
| `KAVENEGAR_API_KEY`, `KAVENEGAR_TEMPLATE` | with kavenegar | key: yes | Kavenegar panel (section 7). |
| `SMSIR_API_KEY`, `SMSIR_TEMPLATE_ID`, `SMSIR_CODE_PARAM` | with smsir | key: yes | SMS.ir panel (section 7). |
| `NEXT_PUBLIC_SITE_URL` | strongly recommended | no | `https://your-domain`. Set at BUILD time (`--build-arg`) and at runtime. |
| `ZARINPAL_MERCHANT_ID` | for online payment | yes | ZarinPal panel, 36 chars. |
| `ZARINPAL_MODE` | for online payment | no | Must be `production` for real money (default `sandbox`). |
| `ADMIN_TOKEN` | to use `/admin` | yes | `openssl rand -hex 32`. Unset = admin disabled (404). |
| `ANTHROPIC_API_KEY` | for Persian translation | yes | Anthropic console (section 8). |
| `TRANSLATE_PROVIDER`, `TRANSLATE_MODEL`, `TRANSLATE_DAILY_BUDGET_CALLS` | optional | no | Defaults: claude if key set, `claude-opus-5-5`, 500 calls/day. |
| `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET` / `EBAY_OAUTH_TOKEN` | optional | yes | eBay developer app (section 9). |
| `PORT`, `BIND_HOST`, `SKIP_MIGRATIONS`, `GIT_SHA` | deployment | no | See `.env.example` section 4. |

- [ ] All required variables set in the host; none committed (`git grep -n AUTH_SECRET` shows only code/docs).
- [ ] `SMS_BASE_URL` and `ZARINPAL_BASE_URL` are NOT set (test-only overrides; the entrypoint warns if they are).
- [ ] Validate before deploying: `docker run --rm --env-file prod.env <image> migrate` fails fast with a clear message if anything required is missing, or run `npm run check-env` with the env loaded.

## 5. Build, migrate, deploy

```bash
docker build -t karwan:$(git rev-parse --short HEAD) \
  --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain \
  --build-arg GIT_SHA=$(git rev-parse --short HEAD) .
```

The build needs outbound network (npm, Prisma engines, **Google Fonts**: `next/font/google` downloads fonts at build time) and no database. `NPM_REGISTRY` / `PRISMA_ENGINES_MIRROR` build args exist for slow or blocked registries. Without a DB the sitemap is generated with static entries only and fills in with products at its first hourly revalidation.

How migrations run: the image contains `prisma/migrations` and a copy of the Prisma CLI at `/opt/prisma-cli`. The default command (`start`) validates env, runs `prisma migrate deploy`, then `node server.js`. Prisma takes a Postgres advisory lock, so concurrent starts are safe. Two alternatives:

- Separate release step: run `docker run --rm --env-file prod.env <image> migrate` (applies migrations and exits) as the host's pre-deploy command, and start the app with `SKIP_MIGRATIONS=1`.
- Plain Node host (no Docker): `npm ci && npx prisma generate && npm run build`, then `npm run start:prod` (= `prisma migrate deploy && node .next/standalone/server.js`).

Checklist:

- [ ] Image builds in CI (this has not been exercised on a machine with Docker yet: do a first build early and fix anything it reports).
- [ ] Database created and empty (or restored), reachable from the app network.
- [ ] Take a backup/snapshot before the first migration of an existing database.
- [ ] Deploy; container becomes healthy (`docker ps` shows `healthy`, `curl https://your-domain/api/health` returns `{"ok":true,"db":"up"}`).
- [ ] Logs show `[env] configuration OK` and "All migrations have been successfully applied" (or "No pending migrations").
- [ ] Graceful shutdown: the platform sends SIGTERM and waits >= 10 s so in-flight requests finish.

## 6. ZarinPal

- [ ] Merchant account active; copy the 36-character merchant id into `ZARINPAL_MERCHANT_ID`.
- [ ] `ZARINPAL_MODE=production` (default is sandbox: no real money moves).
- [ ] Production domain registered/approved in the ZarinPal panel. The callback is `https://<NEXT_PUBLIC_SITE_URL origin>/payments/callback`; the origin must match the registered domain (ZarinPal rejects other domains).
- [ ] The server can reach `payment.zarinpal.com` (section 2).
- [ ] Sandbox rehearsal first (optional): `ZARINPAL_MODE=sandbox` with any 36-char UUID, place an order, pay, check the order flips to paid.
- [ ] **One real low-value test payment** in production: place an order, pay with a real card, land on `/payments/callback`, confirm the order shows as paid in `/admin/orders` and on `/track`.
- [ ] Refund that test payment from the ZarinPal panel (the app has no refund button) and mark the order cancelled in `/admin`.
- [ ] Failed/cancelled payment path checked once (press back / cancel on the gateway): order stays unpaid and can be retried.

## 7. SMS provider (customer sign-in codes)

- [ ] Account created, credit topped up, identity/business verification done if the provider requires it for template or line approval.
- [ ] Sender line obtained/approved (verify templates usually send from the provider's service line).
- [ ] Template created and **approved**, with the code placeholder: Kavenegar template text contains `%token`; SMS.ir template contains `#Code#` (or set `SMSIR_CODE_PARAM` to the placeholder name you used). Put the template name (`KAVENEGAR_TEMPLATE`) or numeric id (`SMSIR_TEMPLATE_ID`) in the env.
- [ ] Open questions to confirm against the provider's current docs / one live test (they were coded from documentation and local fakes only, never against the real services):
  - [ ] Kavenegar: the code sends `POST .../verify/lookup.json` with a form body (docs show GET). Confirm the real API accepts POST; if not, switch to GET in `src/lib/sms/kavenegar.ts` (note that GET puts the code in URLs/logs).
  - [ ] SMS.ir: which `mobile` format does `/v1/send/verify` accept (`09123456789`, `989123456789`, `+98...`)? The app always sends the canonical `09123456789` form (`src/lib/auth/phone.ts`); adjust the provider call in `src/lib/sms/smsir.ts` if the API wants `98...` (rejections show up as status 104).
  - [ ] SMS.ir: the template parameter name must equal the placeholder in the template (default `Code`); confirm, or set `SMSIR_CODE_PARAM`.
- [ ] Live test: sign in at `/login` with your own number; the SMS arrives within a few seconds and the code works; a wrong code and an expired code are rejected; repeated requests hit the limit.

## 8. Anthropic (Persian translation) and budget

- [ ] API key created for this project only; set `ANTHROPIC_API_KEY`. Without it the site works but shows English titles.
- [ ] Spend limit configured in the Anthropic console (workspace limit/alerts) as the real cost ceiling.
- [ ] `TRANSLATE_DAILY_BUDGET_CALLS` chosen (default 500 calls/day). It is counted in memory per process and resets on restart: a safety net, not a billing control.
- [ ] `TRANSLATE_MODEL` chosen (default `claude-opus-5-5`; a smaller model is cheaper).
- [ ] Confirm the server can reach `api.anthropic.com` (section 2). Check one product page shows a Persian title.
- [ ] Translations are cached permanently in `TranslationCache`; include that table in backups.

## 9. eBay (optional)

- [ ] Skip for launch, or: create an eBay Developer app, set `EBAY_CLIENT_ID` / `EBAY_CLIENT_SECRET`, and check production Browse API access is approved for the app. Without it eBay results are marked simulated.
- [ ] If enabled, confirm the live listings appear and prices look sane.

## 10. Admin

- [ ] `ADMIN_TOKEN` generated and stored in a password manager.
- [ ] `/admin/login` works with it; an order's status can be changed; `/admin/orders` lists the test orders.
- [ ] `GET /api/evidence` with header `x-admin-token` returns counters (usage/telemetry); without the header it returns 404.
- [ ] Decide who has the token; rotate it (set a new value, redeploy) when someone leaves. Rotating ends all admin sessions.

## 11. Data

- [ ] Journal articles: from a machine with the repo and `DATABASE_URL` pointing at the production database, run `bun scripts/seed.ts` (or `npx tsx scripts/seed.ts`). The image does not contain the seed script or `tsx`.
- [ ] Legacy SQLite import (only if you want the old warm product cache / FX / search history): `npm run db:import-sqlite` from a machine with the `sqlite3` CLI, the repo and `db/custom.db` (not in the image), `DATABASE_URL` set to production, through a DB tunnel. It is idempotent.
- [ ] Open `/journal` and one article; open `/` and check rails are filled (the first load fetches live and is slower; later loads use `RailCache`/`CarouselCache`).
- [ ] Remove or ignore demo/test orders created during rehearsal.

## 12. Rate limiter and scaling

- [ ] Run exactly **one instance**. `src/lib/rate-limit.ts` is in-memory per process: with N instances the limits multiply by N and reset on every restart; the translation daily budget has the same property. OTP request caps also have DB-backed limits (`src/lib/auth/otp.ts`), but the IP limits do not.
- [ ] If you must scale out: move the limiter store to Redis (`rateLimit` / `rateLimitKey` are the only entry points), set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` at build, share the Next cache (`cacheHandler`) and use a `deploymentId`, per the Next.js self-hosting guide.
- [ ] Client IP comes from `X-Forwarded-For` (see section 3): confirm the proxy overwrites it.
- [ ] Optionally add coarse rate limiting / WAF at the proxy or CDN for `/api/*` as a second layer.

## 13. Monitoring, logs, backups

- [ ] Uptime monitor on `https://your-domain/api/health` (expects HTTP 200 and `"db":"up"`) every 1 min, alert by SMS/Telegram/email. The endpoint is cached for 2 s and does one `SELECT 1`, so frequent polling is safe. Add a second monitor on `/` (content check).
- [ ] Container health check is built in (`HEALTHCHECK`); configure the platform to restart unhealthy containers.
- [ ] Logs: know where to read them (host dashboard, `docker logs -f <container>`). The app logs to stdout/stderr; look for `prisma:error`, `env:`, `health: database check failed`, `[sms` (never expected in production) and unhandled errors. Set log retention/shipping.
- [ ] Error tracking (optional): Sentry or similar; none is wired in today.
- [ ] Backups: automatic daily DB backups enabled at the provider, retention >= 14 days, stored in a different location from the database. Also keep a manual `pg_dump -Fc "$DATABASE_URL" > karwan-$(date +%F).dump` before every release that has migrations.
- [ ] **Restore drill** done once before launch: restore the latest backup into a scratch database, point a throwaway app instance at it (`/api/health` ok, `/admin/orders` shows the orders). Record how long it took.
- [ ] Disk/DB size and connection alerts set at the provider.

## 14. Post-deploy smoke test

Run on the real domain right after each production deploy (and once on mobile, RTL).

- [ ] `GET /api/health` is 200 `{"ok":true,"db":"up"}` (and `sha` matches the deployed commit if `GIT_SHA` was set).
- [ ] `/robots.txt` and `/sitemap.xml` list `https://your-domain/...` URLs, not localhost.
- [ ] Home `/`: loads in Persian, RTL, fonts load (Vazirmatn), rails show product cards with images.
- [ ] `/search?q=` a Persian query and an English one (for example "هدفون" and "ssd"): results, filters and the engine receipt render.
- [ ] A product page (`/product/amazon/<id>`): price in Toman and USD, landed-cost table, Persian title/description, image visible.
- [ ] `/collections`, `/deals`, `/stores`, `/journal` (+ one article), `/faq`, `/about`, `/contact`, `/legal` all return 200 with no template placeholder text.
- [ ] Contact form submission shows success (the row lands in `ContactMessage`; there is no admin screen for it yet).
- [ ] Cart: add two items, change quantity, refresh (persists), remove one.
- [ ] `/login`: request code with your phone, receive the real SMS, sign in; `/account` shows your profile; sign out works.
- [ ] Checkout: fill the form, place the order, get a `KRW-` tracking code.
- [ ] Payment: pay the low-value test order via ZarinPal, return to `/payments/callback`, see it paid; `/track` shows the order; refund it (section 6).
- [ ] `/admin/login` with `ADMIN_TOKEN`, open the order, change status. `/admin` without a session redirects to login.
- [ ] Response headers on `/`: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Content-Security-Policy-Report-Only` present; cookies set by sign-in are `Secure` and `HttpOnly`.
- [ ] Browser console on `/`, a product page and checkout: note CSP report-only violations (see section 15).
- [ ] 404 page renders for `/does-not-exist`.

## 15. Content-Security-Policy: what it takes to enforce

Today `next.config.ts` sends `Content-Security-Policy-Report-Only`. Not enforced in this task. Before switching the header name to `Content-Security-Policy`:

- [ ] Collect violations from real traffic. There is no `report-uri`/`report-to` endpoint yet, so add one (a small route handler that logs the JSON) or watch the browser console during the smoke test.
- [ ] `script-src` currently allows `'unsafe-inline' 'unsafe-eval'`, which makes the policy nearly useless against XSS. `'unsafe-eval'` is not needed in production (only in `next dev`): drop it for production builds. Replacing `'unsafe-inline'` needs per-request nonces generated in `src/proxy.ts` (today it only guards `/admin`; the matcher would have to cover pages), which forces **dynamic rendering of every page** (the static pages `/about`, `/faq`, `/cart`, ... lose static prerendering and CDN caching). See `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`.
- [ ] `style-src 'unsafe-inline'` is typically still required (React inline style attributes); `https://fonts.googleapis.com` and `font-src https://fonts.gstatic.com` can likely be removed, since `next/font/google` self-hosts the fonts after the build.
- [ ] `img-src` hosts must cover every image host the catalog can return. Today the DB only contains `m.media-amazon.com` and `ae-pic-a1.aliexpress-media.com`, but product rows accept any `https://` image URL: restrict at ingestion or widen the list. The images use plain `<img>`, so `images.remotePatterns` in `next.config.ts` is currently unused.
- [ ] `connect-src 'self'` is fine as long as the browser never calls third parties directly. The ZarinPal hand-off is `window.location.assign(url)` (a navigation, not covered by `connect-src`); if it is ever changed to a form POST, `form-action 'self'` would block it and needs the gateway host added.
- [ ] Add `upgrade-insecure-requests` and a `report-to` directive; keep `frame-ancestors 'none'`.
- [ ] Re-run the full Playwright suite and this smoke test with the enforced header on staging first.

## 16. Rollback

- [ ] Keep the previous image tag available in the registry (tag every build with the commit sha; never rely only on `latest`).
- [ ] App rollback: redeploy the previous image tag. Safe as long as the previous version works with the current schema.
- [ ] Schema: migrations are forward-only (`prisma migrate deploy` has no down). Write migrations additively (add columns/tables first, remove only in a later release) so the old image keeps working. If a migration must be undone: restore the pre-release backup/snapshot taken in section 5 (data written since is lost), or hand-write a corrective migration.
- [ ] After a rollback, check `/api/health`, run the smoke test (sections 14), and note what happened.
- [ ] If payments misbehave: set `ZARINPAL_MERCHANT_ID` empty and redeploy to disable online payment (checkout still places orders) while investigating.

## 17. Go-live day

- [ ] Section 14 passes on the real domain; section 6 real payment + refund done.
- [ ] Backups confirmed running; restore drill done; monitors green and alerting reaches a human.
- [ ] `robots.txt` allows indexing (it does by default); submit `https://your-domain/sitemap.xml` in the search console(s).
- [ ] Announce; watch logs, `/admin/orders`, SMS credit and the Anthropic spend for the first days.
