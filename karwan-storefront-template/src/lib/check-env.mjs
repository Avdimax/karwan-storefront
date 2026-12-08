// Production environment check, run by scripts/docker-entrypoint.sh before migrations/server start
// (the Dockerfile copies this file to /app/scripts/check-env.mjs; it lives under src/ so e2e staging and tests see it).
// Plain ESM with no dependencies: the standalone image contains no TypeScript sources, so this
// MIRRORS the rules in src/env.ts, src/lib/auth/crypto.ts and src/lib/sms/index.ts (a vitest parity
// test, src/lib/__tests__/check-env.test.ts, fails if they drift apart).
//
//   node src/lib/check-env.mjs            full check (server start; also `npm run check-env`)
//   node src/lib/check-env.mjs --db-only  only DATABASE_URL (migrate-only release step)
//
// Exit 0 = OK (warnings are printed but do not fail), exit 1 = fatal misconfiguration.
import { fileURLToPath } from "node:url";

const val = (env, k) => {
  const v = env[k];
  return typeof v === "string" && v.trim().length > 0 ? v.trim() : undefined;
};
const isUrl = (v) => {
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
};

/** @returns {{ errors: string[], warnings: string[] }} */
export function checkProductionEnv(env, { dbOnly = false } = {}) {
  const errors = [];
  const warnings = [];

  const db = val(env, "DATABASE_URL");
  if (!db) errors.push("DATABASE_URL is required (postgresql://user:pass@host:5432/db?schema=public).");
  else if (!/^postgres(ql)?:\/\//i.test(db)) errors.push("DATABASE_URL must be a PostgreSQL URL (postgresql://...).");
  if (dbOnly) return { errors, warnings };

  // Customer sign-in
  const secret = val(env, "AUTH_SECRET");
  if (!secret || secret.length < 16) {
    errors.push("AUTH_SECRET is required in production and must be at least 16 characters (generate: openssl rand -hex 32).");
  }
  const sms = val(env, "SMS_PROVIDER");
  if (!sms) errors.push('SMS_PROVIDER must be "kavenegar" or "smsir" in production.');
  else if (sms === "console") errors.push('SMS_PROVIDER=console is not allowed in production (it prints sign-in codes to the logs). Use "kavenegar" or "smsir".');
  else if (sms === "kavenegar") {
    if (!val(env, "KAVENEGAR_API_KEY") || !val(env, "KAVENEGAR_TEMPLATE")) errors.push("SMS_PROVIDER=kavenegar requires KAVENEGAR_API_KEY and KAVENEGAR_TEMPLATE.");
  } else if (sms === "smsir") {
    const id = Number(val(env, "SMSIR_TEMPLATE_ID"));
    if (!val(env, "SMSIR_API_KEY") || !Number.isInteger(id) || id <= 0) errors.push("SMS_PROVIDER=smsir requires SMSIR_API_KEY and a numeric SMSIR_TEMPLATE_ID.");
  } else errors.push(`SMS_PROVIDER must be one of kavenegar, smsir (got "${sms}").`);
  if (val(env, "SMS_BASE_URL")) warnings.push("SMS_BASE_URL is set: SMS requests go to that host instead of the provider's real API (test-only override).");

  // Enums / numbers that src/env.ts validates
  const site = val(env, "NEXT_PUBLIC_SITE_URL");
  if (site && !isUrl(site)) errors.push("NEXT_PUBLIC_SITE_URL must be an absolute URL (https://example.ir).");
  if (!site) warnings.push("NEXT_PUBLIC_SITE_URL is not set: payment callbacks fall back to the request origin and CSRF checks only trust the Host header. It must ALSO have been set at BUILD time (canonical URLs, sitemap, robots, JSON-LD are baked into the build).");
  else if (!/^https:\/\//i.test(site)) warnings.push("NEXT_PUBLIC_SITE_URL is not https: session cookies are Secure in production and will not work over plain http.");
  const tp = val(env, "TRANSLATE_PROVIDER");
  if (tp && !["claude", "none"].includes(tp)) errors.push('TRANSLATE_PROVIDER must be "claude" or "none".');
  const budget = val(env, "TRANSLATE_DAILY_BUDGET_CALLS");
  if (budget !== undefined && !(Number.isInteger(Number(budget)) && Number(budget) >= 0)) errors.push("TRANSLATE_DAILY_BUDGET_CALLS must be a non-negative integer.");
  const zm = val(env, "ZARINPAL_MODE");
  if (zm && !["sandbox", "production"].includes(zm)) errors.push('ZARINPAL_MODE must be "sandbox" or "production".');
  const zb = val(env, "ZARINPAL_BASE_URL");
  if (zb && !isUrl(zb)) errors.push("ZARINPAL_BASE_URL must be an absolute URL.");
  if (zb) warnings.push("ZARINPAL_BASE_URL is set: payments go to that host instead of ZarinPal (test-only override).");

  // Not fatal, but almost certainly not what you want in production
  if (!val(env, "ZARINPAL_MERCHANT_ID")) warnings.push("ZARINPAL_MERCHANT_ID is not set: online payment is unavailable (orders are still created).");
  else if ((zm ?? "sandbox") !== "production") warnings.push('ZARINPAL_MODE is not "production": payments hit the ZarinPal sandbox and no real money moves.');
  if (!val(env, "ADMIN_TOKEN")) warnings.push("ADMIN_TOKEN is not set: /admin and /api/admin return 404 (admin disabled).");
  if (!val(env, "ANTHROPIC_API_KEY") && tp !== "none") warnings.push("ANTHROPIC_API_KEY is not set: Persian translation is disabled (English titles are shown).");

  return { errors, warnings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { errors, warnings } = checkProductionEnv(process.env, { dbOnly: process.argv.includes("--db-only") });
  for (const w of warnings) console.warn(`[env] warning: ${w}`);
  if (errors.length > 0) {
    console.error("[env] FATAL: invalid production configuration, refusing to start:");
    for (const e of errors) console.error(`[env]   - ${e}`);
    console.error("[env] See .env.example and docs/LAUNCH-CHECKLIST.md.");
    process.exit(1);
  }
  console.log("[env] configuration OK");
}
