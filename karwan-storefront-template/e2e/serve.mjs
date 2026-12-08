// Starts the app for Playwright (used as `webServer.command`):
//   1. empty PostgreSQL schema in the e2e database (E2E_DATABASE_URL, default: `karwan_e2e` on the
//      server of DATABASE_URL; the name must contain "e2e"), `prisma migrate deploy`, then fixtures
//   2. stages a copy of the app under .next/e2e-app (own dist dir => never touches the
//      user's `next dev` on :3000 or its lock / .next/dev)
//   3. production build + `next start -p PORT`
// Env: E2E_PORT (3100), E2E_SKIP_BUILD=1 reuses an existing staged build (local iteration only).
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { assertE2eUrl, resolveE2eDatabaseUrl } from "./db.mjs";
import { startFakeZarinpal } from "./fake-zarinpal.mjs";
import { startFakeSms } from "./fake-sms.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = process.env.E2E_PORT ?? "3100";
const dbUrl = resolveE2eDatabaseUrl(root);
const dbInfo = assertE2eUrl(dbUrl); // throws (=> webServer fails) unless the database name contains "e2e"
const stage = join(root, ".next", "e2e-app");
const nodeBin = process.execPath;
const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");
const prismaBin = join(root, "node_modules", "prisma", "build", "index.js");

const env = { ...process.env, DATABASE_URL: dbUrl, NEXT_TELEMETRY_DISABLED: "1" };
for (const k of ["ANTHROPIC_API_KEY", "EBAY_CLIENT_ID", "EBAY_CLIENT_SECRET", "EBAY_OAUTH_TOKEN", "NEXT_PUBLIC_SITE_URL"]) {
  delete env[k];
}
// Payments: a local fake ZarinPal gateway (the e2e server blocks every non-local host).
// E2E_ZARINPAL_PORT (3199) must match e2e/support.ts; block-network.cjs already allows localhost on any port.
const zpPort = Number(process.env.E2E_ZARINPAL_PORT ?? 3199);
env.ZARINPAL_MERCHANT_ID = "e2e00000-0000-4000-8000-000000000000";
env.ZARINPAL_MODE = "sandbox";
env.ZARINPAL_BASE_URL = `http://localhost:${zpPort}`;

// Customer sign-in: Kavenegar provider pointed at a local fake (E2E_SMS_PORT 3198, must match e2e/support.ts).
const smsPort = Number(process.env.E2E_SMS_PORT ?? 3198);
env.AUTH_SECRET = "e2e-auth-secret-0123456789abcdef0123456789abcdef";
env.SMS_PROVIDER = "kavenegar";
env.SMS_BASE_URL = `http://localhost:${smsPort}`;
env.KAVENEGAR_API_KEY = "e2e-kavenegar-key";
env.KAVENEGAR_TEMPLATE = "karwan-otp";

function run(args, cwd, extraEnv = {}) {
  const r = spawnSync(nodeBin, args, { cwd, env: { ...env, ...extraEnv }, stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`[e2e] command failed: node ${args.join(" ")}`);
    process.exit(r.status ?? 1);
  }
}

// ---------- 1. database ----------
// Create the e2e database if it does not exist yet (via the maintenance DB), then wipe its schema.
// Both steps are guarded by assertE2eUrl() above: only a database whose name contains "e2e" is touched.
{
  const admin = new URL(dbUrl);
  admin.pathname = "/postgres";
  admin.search = "";
  const p = new PrismaClient({ datasources: { db: { url: admin.toString() } } });
  try {
    const found = await p.$queryRawUnsafe("SELECT 1 AS x FROM pg_database WHERE datname = $1", dbInfo.name);
    if (found.length === 0) {
      await p.$executeRawUnsafe(`CREATE DATABASE "${dbInfo.name}"`);
      console.log(`[e2e] created database ${dbInfo.name}`);
    }
  } catch (e) {
    console.warn(`[e2e] could not check/create database ${dbInfo.name} (continuing): ${e.message}`);
  } finally {
    await p.$disconnect();
  }
}
{
  const p = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  try {
    await p.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${dbInfo.schema}" CASCADE`);
    await p.$executeRawUnsafe(`CREATE SCHEMA "${dbInfo.schema}"`);
  } finally {
    await p.$disconnect();
  }
}
// Apply the committed migrations onto the empty schema (same path as production).
run([prismaBin, "migrate", "deploy"], root);

const data = JSON.parse(readFileSync(join(root, "e2e", "data", "fixtures.json"), "utf8"));
const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
const now = new Date();
await prisma.fxRate.create({ data: { usdIrr: data.usdIrr, source: "e2e-fixture", fetchedAt: now } });
for (const p of [...data.products, ...data.blocked]) {
  await prisma.productCache.create({ data: { ...p, lastSeenAt: now, firstSeenAt: now } });
}
// Home-page rails: fresh RailCache rows so "/" and "/stores" never go to the live adapters.
for (const r of data.rails) {
  const items = Array.from({ length: 5 }, (_, i) => ({
    store: r.store,
    externalId: `E2E-${r.id}-${i + 1}`,
    title: `Demo listing ${r.id} number ${i + 1}`,
    titleFa: null,
    url: `https://example.com/${r.id}/${i + 1}`,
    image: r.store === "amazon" ? "https://m.media-amazon.com/images/I/e2e-rail.jpg" : "https://ae01.alicdn.com/kf/e2e-rail.jpg",
    priceUsd: 20 + i * 5,
    rating: 4.2,
    reviews: 100 + i,
  }));
  await prisma.railCache.create({
    data: { id: r.id, store: r.store, query: r.query, itemsJson: JSON.stringify(items), ms: 1, fetchedAt: now },
  });
}
await prisma.$disconnect();
console.log(`[e2e] database ready: ${dbInfo.name} @ ${dbInfo.host}`);

// ---------- 2. staged app + 3. build ----------
const nodeOptions = `--require ${JSON.stringify(join(root, "e2e", "block-network.cjs"))}`;
const buildId = join(stage, ".next", "BUILD_ID");
if (process.env.E2E_SKIP_BUILD === "1" && existsSync(buildId)) {
  console.log("[e2e] E2E_SKIP_BUILD=1: reusing existing staged build");
} else {
  for (const d of ["src", "public"]) rmSync(join(stage, d), { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  for (const f of ["src", "public", "tsconfig.json", "postcss.config.mjs", "tailwind.config.ts", "package.json", "components.json"]) {
    if (existsSync(join(root, f))) cpSync(join(root, f), join(stage, f), { recursive: true });
  }
  cpSync(join(root, "next.config.ts"), join(stage, "base.config.ts"));
  writeFileSync(
    join(stage, "next.config.ts"),
    [
      `import base from "./base.config";`,
      `import type { NextConfig } from "next";`,
      `// e2e stage: same config as the app, minus standalone output; turbopack root is the real`,
      `// project so node_modules (a parent directory of the stage) resolves.`,
      `const config: NextConfig = { ...base, output: undefined, turbopack: { root: ${JSON.stringify(root)} } };`,
      `export default config;`,
      ``,
    ].join("\n")
  );
  // Build keeps network access: next/font/google downloads the fonts at build time (self-hosted after).
  run([nextBin, "build"], stage);
}

// ---------- start ----------
const fakeZarinpal = startFakeZarinpal(zpPort);
console.log(`[e2e] fake ZarinPal gateway on :${zpPort}`);
const fakeSms = startFakeSms(smsPort);
console.log(`[e2e] fake SMS provider on :${smsPort}`);
const server = spawn(nodeBin, [nextBin, "start", "-p", port], {
  cwd: stage,
  env: { ...env, NODE_ENV: "production", NODE_OPTIONS: nodeOptions },
  stdio: "inherit",
});
const stop = () => {
  fakeZarinpal.close();
  fakeSms.close();
  server.kill("SIGTERM");
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
server.on("exit", (code) => {
  fakeZarinpal.close();
  fakeSms.close();
  process.exit(code ?? 0);
});
