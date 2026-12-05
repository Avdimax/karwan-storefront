// Starts the app for Playwright (used as `webServer.command`):
//   1. fresh SQLite DB (db/e2e.db) from the CURRENT prisma schema, then seeded with fixtures
//   2. stages a copy of the app under .next/e2e-app (own dist dir => never touches the
//      user's `next dev` on :3000 or its lock / .next/dev)
//   3. production build + `next start -p PORT`
// Env: E2E_PORT (3100), E2E_SKIP_BUILD=1 reuses an existing staged build (local iteration only).
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = process.env.E2E_PORT ?? "3100";
const dbFile = join(root, "db", "e2e.db");
const stage = join(root, ".next", "e2e-app");
const nodeBin = process.execPath;
const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");
const prismaBin = join(root, "node_modules", "prisma", "build", "index.js");

const env = { ...process.env, DATABASE_URL: `file:${dbFile}`, NEXT_TELEMETRY_DISABLED: "1" };
for (const k of ["ANTHROPIC_API_KEY", "EBAY_CLIENT_ID", "EBAY_CLIENT_SECRET", "EBAY_OAUTH_TOKEN", "NEXT_PUBLIC_SITE_URL"]) {
  delete env[k];
}

function run(args, cwd, extraEnv = {}) {
  const r = spawnSync(nodeBin, args, { cwd, env: { ...env, ...extraEnv }, stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`[e2e] command failed: node ${args.join(" ")}`);
    process.exit(r.status ?? 1);
  }
}

// ---------- 1. database ----------
mkdirSync(dirname(dbFile), { recursive: true });
for (const s of ["", "-journal", "-wal", "-shm"]) rmSync(dbFile + s, { force: true });
// The DB file was deleted above, so a plain push onto a brand-new file applies the current schema
// (no destructive flags needed; this never touches db/custom.db or any other database).
run([prismaBin, "db", "push", "--skip-generate"], root);

const data = JSON.parse(readFileSync(join(root, "e2e", "data", "fixtures.json"), "utf8"));
const prisma = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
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
console.log(`[e2e] database ready: ${dbFile}`);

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
const server = spawn(nodeBin, [nextBin, "start", "-p", port], {
  cwd: stage,
  env: { ...env, NODE_ENV: "production", NODE_OPTIONS: nodeOptions },
  stdio: "inherit",
});
const stop = () => server.kill("SIGTERM");
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
server.on("exit", (code) => process.exit(code ?? 0));
