# Deploying KARWAN on Liara (liara.ir)

Step-by-step for the owner. Persian labels from the Liara console are in parentheses. Everything here follows
Liara's public docs (links inline); items the docs do not state are marked **VERIFY** and must be checked on the
first real deploy. Generic go-live work (legal, ZarinPal approval, SMS templates, smoke test) stays in
[`LAUNCH-CHECKLIST.md`](LAUNCH-CHECKLIST.md).

What is in the repo for this:

| File | Purpose |
|---|---|
| `liara.json` | Docker platform, port 3000, build location `germany`, health check on `/api/health` |
| `.liaraignore` | What `liara deploy` never uploads (secrets, `db/`, `node_modules`, tests...) |
| `Dockerfile`, `scripts/docker-entrypoint.sh` | Unchanged: the image checks env, runs `prisma migrate deploy`, starts Next |
| `../.github/workflows/deploy-liara.yml` (git root) | Manual GitHub Action deploy |

## 0. Decisions already made

- **Build location `germany`** ([build location](https://docs.liara.ir/paas/details/build-location/)): the build downloads npm packages,
  Prisma engines and Google Fonts (`next/font/google`). Liara says package downloads are unrestricted from Germany and restricted from
  Iran; the price is a slower push of the finished image. If you switch to `iran`, pass the mirror build arg
  `--build-arg NPM_REGISTRY=https://package-mirror.liara.ir/repository/npm/` ([npm mirror](https://docs.liara.ir/mirrors/npm/)); Liara documents
  no mirror for Prisma engines or Google Fonts, so an Iran build may still fail at those steps.
- **Build args come from the CLI, not `liara.json`.** `liara.json` supports `build.args` (literal `NAME=value` strings) but the site URL is
  yours to choose and the git sha changes every deploy, so both are passed with `--build-arg` (the workflow does this). Nothing to edit in the file.
- **Runtime env vars live in the Liara app** (panel or `liara env:set`), never in the repo or image.
- **Zero-downtime** is on by default for every Liara app; there is no `liara.json` key for it ([docs](https://docs.liara.ir/paas/details/zero-downtime-deployment/)).
  It is toggled in the app's settings. Keep it on. Consequence: during a deploy the new version starts (and runs migrations) while the old
  one still serves, so migrations must stay additive (see section 10).
- **No disk.** Nothing in `src/` writes to the local filesystem (grep for `writeFile|appendFile|createWriteStream|mkdir|fs` finds nothing); uploads
  are not stored locally. `.next/cache` (image optimiser / ISR) is ephemeral and rebuilds itself. Do not attach a disk.
- `liara.json` has `"platform": "docker"` and no `"app"`. Liara warns against `app`/`platform` in the file for deploys through the panel's
  GitHub integration ([quick start](https://docs.liara.ir/paas/docker/quick-start/)); we deploy with the CLI/Action only, and the app name is
  passed with `--app`. Do not use the panel's GitHub integration with this file.

## 1. Create the PostgreSQL 17 database

([quick setup](https://docs.liara.ir/dbaas/postgresql/quick-setup/))

1. Sign in to <https://console.liara.ir>, pick your account or team, open **Database** (پایگاه داده) and create **PostgreSQL**.
2. **Version: 17** (the one CI and the README use; confirm it is listed, otherwise 16 works).
3. **Identifier**: e.g. `karwan-db` (unique in your account; it is the private-network host name, **VERIFY** in the connection section).
4. **Private network** (شبکه خصوصی): create one, e.g. `karwan-net`. The app must be created in the same network, and a network cannot be
   changed after an app exists ([private network](https://docs.liara.ir/paas/details/private-network/)).
5. Plan: suggested start **1 vCPU / 1 GB RAM**, enough for a single-shop store. Resize later if needed.
6. Leave **public network access** off (Liara recommends private-only). Turn it on only temporarily for section 8.
7. After it starts, create a dedicated database (the default is `postgres`), e.g. `karwan`, and note the connection details shown
   under **Connection method** (روش اتصال) for the *private* network.
8. Connection string for the app:
   `DATABASE_URL=postgresql://USER:PASSWORD@PRIVATE_HOST:5432/karwan?schema=public`
   Add `&connection_limit=10` if you see "too many connections". TLS is usually unnecessary on the private network; if the panel says it
   is required append `&sslmode=require`. Liara also injects ready-made URI variables for databases on a private network
   ([env vars](https://docs.liara.ir/paas/details/envs/)): you may reuse or rename them, but our app only reads `DATABASE_URL`.

## 2. Create the Docker app

([quick start](https://docs.liara.ir/paas/docker/quick-start/))

1. Console: **Apps** (برنامه‌ها) > create, platform **Docker**, app ID e.g. `karwan` (this is `LIARA_APP_NAME` below), the **same private
   network** as the database, plan suggestion **1 vCPU / 2 GB RAM**. (CLI alternative: `liara network create`, `liara create`.)
2. Do not deploy yet: set the environment variables first (section 3).

## 3. Environment variables

Set in the app: **Settings** (تنظیمات) > **Variables** (متغیرها); tabs "COPY/PASTE" and "Upload ENV file" accept a whole file
([env docs](https://docs.liara.ir/paas/details/envs/)). CLI: `liara env:set` (check `liara env:set --help`). Generate every secret with
`openssl rand -hex 32`. Do not put quotes around values in the paste box. Rules are enforced at container start by `src/lib/check-env.mjs`:
the container refuses to start if a required one is wrong, and the logs say which.

| Variable | Required? | Secret | Value / rule |
|---|---|---|---|
| `DATABASE_URL` | **required** | yes | From section 1. Must start with `postgresql://`. |
| `AUTH_SECRET` | **required** | yes | `openssl rand -hex 32` (>= 16 chars). Rotating it signs every customer out. |
| `SMS_PROVIDER` | **required** | no | `kavenegar` or `smsir`. `console` is refused in production. |
| `KAVENEGAR_API_KEY`, `KAVENEGAR_TEMPLATE` | required **if** `SMS_PROVIDER=kavenegar` | key | Kavenegar panel; the template text must contain `%token`. |
| `SMSIR_API_KEY`, `SMSIR_TEMPLATE_ID` | required **if** `SMS_PROVIDER=smsir` | key | `SMSIR_TEMPLATE_ID` must be a positive integer. |
| `SMSIR_CODE_PARAM` | optional | no | Template placeholder name, default `Code`. |
| `NEXT_PUBLIC_SITE_URL` | strongly recommended | no | `https://your-domain.ir`, **also a build arg** (section 5). |
| `ZARINPAL_MERCHANT_ID` | for online payment | yes | 36 chars. Without it checkout still creates orders but cannot take payment. |
| `ZARINPAL_MODE` | for online payment | no | Keep `sandbox` until ZarinPal has approved the merchant for your domain, then set `production` (otherwise no real money moves). |
| `ADMIN_TOKEN` | to use `/admin` | yes | `openssl rand -hex 32`. Unset = admin returns 404. |
| `ANTHROPIC_API_KEY` | optional | yes | Persian translation. Unset = English titles. See the outage note in section 11. |
| `TRANSLATE_PROVIDER`, `TRANSLATE_MODEL`, `TRANSLATE_DAILY_BUDGET_CALLS` | optional | no | `claude`/`none`; defaults are fine. |
| `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`, `EBAY_OAUTH_TOKEN` | optional | yes | Live eBay listings; otherwise marked-simulated ones. |
| `PORT`, `BIND_HOST`, `SKIP_MIGRATIONS`, `GIT_SHA` | **do not set** | no | `PORT` defaults to 3000 and matches `liara.json`; `GIT_SHA` comes from the build arg. |
| `SMS_BASE_URL`, `ZARINPAL_BASE_URL`, `E2E_DATABASE_URL` | **never** | no | Test-only overrides. |

Whether Liara variables are also visible to the image build is not documented (**VERIFY**); it does not matter, because the only build-time
value is `NEXT_PUBLIC_SITE_URL`, passed explicitly as a build arg.

## 4. Static outbound IP (ZarinPal and SMS allow-lists)

([static IP](https://docs.liara.ir/paas/details/static-ip/))

1. App > settings: enable **Enable static IP** (فعال‌کردن آی‌پی ثابت). The IP appears in the app's general information. All outgoing
   requests then leave from it.
2. Liara states the IP is shared with other Liara apps and is outbound-only; it is fine to give to a bank or provider for allow-listing.
   By default the outbound IP is variable and can change, so **enable this before** registering anything.
3. Register that IP in the **ZarinPal panel** (ZarinPal only accepts payment requests from registered IPs, enforced from Shahrivar 1405) and
   in the **SMS provider's panel** if it has an IP allow-list.
4. Re-check the IP in the console before launch and whenever Liara migrates the app (**VERIFY** that it is stable across deploys).

## 5. First deploy from a laptop

Needs Node 22. Do not commit the API token.

```bash
npm install --global @liara/cli@9.7.0          # same version the GitHub Action pins
liara login                                       # or add --api-token "$LIARA_API_TOKEN" to deploy
cd karwan-storefront-template
liara deploy --app karwan \
  --build-arg NEXT_PUBLIC_SITE_URL=https://karwan-xxxx.liara.run \
  --build-arg GIT_SHA=$(git rev-parse --short HEAD)
```

Flags from the [CLI reference](https://docs.liara.ir/references/cli/deploy-app/): `--app`, `--api-token`, `--build-arg` (repeatable),
`--build-location`, `--team-id`, `--message`, `--no-cache`, `--detach`, `--no-app-logs`. Use the temporary Liara subdomain for the very first
deploy; the real domain comes in section 6, and then you redeploy.

- `.liaraignore` decides what is uploaded. Per [Liara](https://docs.liara.ir/paas/details/ignoring-files/) it takes priority over
  `.dockerignore`/`.gitignore`, and only works with the CLI (not console zip uploads). The file mirrors `.dockerignore` and deliberately does NOT
  exclude `Dockerfile` or `liara.json`.
- The image build takes several minutes (~2 GB RAM needed on the builder; npm ci, Prisma, `next build`).
- **Migrations**: on every container start the entrypoint runs `prisma migrate deploy` before `node server.js` (advisory-locked, safe if two
  containers start together). A failing migration stops the container, so the previous release keeps serving.
- The health check in `liara.json` is documented at [health check](https://docs.liara.ir/paas/details/health-check/). Liara only moves
  traffic to the new release if the check passes, and restarts the app if it later fails.
  **VERIFY the units.** That page says `interval`, `timeout` and `startPeriod` are *milliseconds* but its own examples (30, 15, 5) read
  like seconds. `liara.json` uses 30 / 10 / 60 (seconds-style) because milliseconds that small would make every check time out. If the
  first deploy is cancelled with health-check failures, change to `"interval": 30000, "timeout": 10000, "startPeriod": 60000` and redeploy.
  The command is `node -e fetch(...)` (same as the Dockerfile `HEALTHCHECK`): the slim image has no curl, and Liara's own docs allow any tool
  installed in the image.

## 6. Domain and SSL

([add a domain](https://docs.liara.ir/paas/domains/add-domain/); `.ir` domains are recommended for Iranian users and for ZarinPal/e-Namad.)

1. App > **Domains** (دامنه‌ها) > add your domain (and `www` if wanted). The console shows DNS records to create at your DNS provider:
   an ALIAS/CNAME to Liara for the host, a TXT for ownership, and a CNAME for SSL validation. Add them; the status turns green when correct.
2. Enable SSL (Liara issues the certificate). If you front it with Cloudflare, use the *Flexible* setting the Liara page describes.
3. Choose apex vs `www` and redirect the other to it. Confirm that `https://your-domain/` loads and that `HTTP` redirects to HTTPS
   (HSTS is sent in production for a year: HTTPS must work before real traffic).
4. **Set `NEXT_PUBLIC_SITE_URL=https://your-domain.ir` in two places and redeploy**: the app's runtime variables (section 3) and the
   `--build-arg` (or the GitHub variable, section 7). It is baked into canonical URLs, sitemap, robots and JSON-LD at build time, so changing the
   variable alone is not enough: run a new deploy.
5. Client IP: the rate limiter trusts the first `X-Forwarded-For` entry. The Liara docs do not say whether its proxy overwrites or appends it
   (**VERIFY**: from a laptop send `curl -H 'X-Forwarded-For: 1.2.3.4' https://your-domain/api/health` and check the logs/behaviour; see
   LAUNCH-CHECKLIST section 3).

## 7. Deploy from GitHub Actions

Workflow: `.github/workflows/deploy-liara.yml` (git root). Manual trigger only (**Actions > Deploy to Liara > Run workflow**).

One-time setup (GitHub repo > Settings > Secrets and variables > Actions):

| Kind | Name | Value |
|---|---|---|
| Secret | `LIARA_API_TOKEN` | Liara console > API (دسترسی API) > create a token |
| Variable | `LIARA_APP_NAME` | the app ID, e.g. `karwan` (a secret of the same name also works) |
| Variable | `NEXT_PUBLIC_SITE_URL` | `https://your-domain.ir` |
| Variable (optional) | `LIARA_TEAM_ID` | only if the app is in a Liara team |

The run fails immediately and says which of these is missing. It then refuses to deploy unless the `CI` workflow has completed successfully for
that exact commit (override with the `skip_ci_check` input, emergencies only), installs the pinned CLI (`@liara/cli@9.7.0`; the
[Liara GitHub guide](https://docs.liara.ir/paas/cicd/github/) shows the same `npm i -g @liara/cli@<major>` + `liara deploy --app --api-token
--no-app-logs` pattern) and deploys with `GIT_SHA` and the site URL as build args. To deploy on every push to `main`, uncomment the `push`
trigger (read the comment above it first).

## 8. Importing existing data

Legacy SQLite data (`db/custom.db`: journal articles, warm product cache, FX snapshots) and journal seeds are loaded from your laptop.
Migrations must have run first (a successful first deploy does this).

1. DB > settings: temporarily enable **public network access** and copy the *public* connection details.
2. From the app directory:
   ```bash
   export DATABASE_URL='postgresql://USER:PASSWORD@PUBLIC_HOST:PUBLIC_PORT/karwan?schema=public'   # + &sslmode=require if needed
   npm run db:import-sqlite            # needs the sqlite3 CLI; re-runnable upsert; prints a row-count check
   bun scripts/seed.ts                 # journal articles (optional; see the file header)
   ```
3. **Turn public access off again** and unset the shell variable. Then open `/journal` and check the rails.

## 9. Logs and health

- Console: app > **Logs** (لاگ‌ها). CLI: `liara logs --app karwan -f --since "1 hour ago"` (`-f` follow; on newer CLIs the command is
  `liara app logs`; check `--help`) ([logs](https://docs.liara.ir/references/cli/see-app-logs/)).
- Look for `[entrypoint]` lines (env check, migrations, "starting server"), `[env] FATAL` (misconfiguration), `prisma:error` and
  `health: database check failed`.
- `curl -s https://your-domain/api/health` returns `{"ok":true,"db":"up","sha":"<deployed commit>"}`. Put an external uptime monitor on it.
- Then run the smoke test in `LAUNCH-CHECKLIST.md` section 14.

## 10. Backups, restores, rollback

**Backups.** Liara's PostgreSQL service backs databases up **daily and automatically**, and you can create one on demand from the database's
**Backup** menu (**Create backup**, ایجاد فایل پشتیبان) ([backups](https://docs.liara.ir/dbaas/postgresql/how-tos/create-backup/)). Retention
is not stated (**VERIFY**; the checklist wants >= 14 days, so also keep your own copies). Before any release that contains a migration
take a manual dump (temporary public access, client version 17):

```bash
pg_dump -Fc "$DATABASE_URL_PUBLIC" > karwan-$(date +%F).dump
```

**Restore drill** (do once before launch): create a scratch database, restore, point a throwaway app at it, check `/api/health` and
`/admin/orders` ([restore doc](https://docs.liara.ir/dbaas/postgresql/how-tos/restore-backup/)):

```bash
pg_restore -h HOST -p PORT -U USER -F c --create -d postgres karwan-YYYY-MM-DD.dump
```

**Rollback.** Liara announced a one-click *Rollback* to a previous release in the console, which also restores environment variables
([blog](https://liara.ir/blog/rollback-mariadb-adminer/)); the docs do not say where the button is or whether it reuses the built image
(**VERIFY** in the console). Reliable fallback: check out the previous good commit and deploy it again (re-run the Action with `ref` set to that
commit, or `liara deploy` locally); `GIT_SHA` shows what is live. Migrations are forward-only: keep them additive so the older image still works
with the newer schema, and if one must be undone restore the pre-release dump (data written since is lost). If payments misbehave, set
`ZARINPAL_MERCHANT_ID` empty and redeploy.

## 11. Known limits

- **Single instance only.** The rate limiter and the translation daily budget are in memory; do not scale the app beyond 1 replica.
  Zero-downtime deploys overlap two containers for a few minutes, which is acceptable.
- **International internet cuts.** Liara is domestic, so the site, the database, ZarinPal and the SMS providers keep working. Outbound
  calls to foreign services (Amazon/AliExpress/eBay catalog, Anthropic translation, FX rate sources) fail; the app degrades to cached
  data, no live listings and no new Persian translation. Customers' browsers must also reach Amazon/AliExpress image CDNs themselves.
  Check with `curl -sI` from the app (Liara terminal/logs) that each foreign host is reachable at all from Liara's network; reachability from
  Liara to those hosts is not guaranteed by its docs (**VERIFY**).
- Env var changes take effect after the app restarts/redeploys (**VERIFY** whether Liara restarts automatically when you save).

## What can only be verified with a real account

Health check units; whether saved variables restart the app; DB private host name and TLS requirement; static IP stability across deploys;
`X-Forwarded-For` behaviour; where the rollback button is; backup retention; PostgreSQL 17 being offered; reachability of foreign hosts
from Liara; a full Germany-location build succeeding end to end.
