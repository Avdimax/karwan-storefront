// Typed, lazily-parsed server environment. Importing this module never throws.
import { z } from "zod";

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

const schema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .refine((v) => /^postgres(ql)?:\/\//i.test(v.trim()), {
      message:
        "DATABASE_URL must be a PostgreSQL URL (postgresql://user:pass@host:5432/db). SQLite file: URLs are no longer supported; see README > Database.",
    }),
  NEXT_PUBLIC_SITE_URL: optionalString.pipe(z.string().url().optional()),
  ANTHROPIC_API_KEY: optionalString,
  TRANSLATE_PROVIDER: optionalString.pipe(z.enum(["claude", "none"]).optional()),
  TRANSLATE_MODEL: optionalString.transform((v) => v ?? "claude-opus-5-5"),
  TRANSLATE_DAILY_BUDGET_CALLS: optionalString
    .transform((v) => (v === undefined ? 500 : Number(v)))
    .pipe(z.number().int().min(0)),
  EBAY_CLIENT_ID: optionalString,
  EBAY_CLIENT_SECRET: optionalString,
  EBAY_OAUTH_TOKEN: optionalString,
  ADMIN_TOKEN: optionalString,
  ZARINPAL_MERCHANT_ID: optionalString,
  ZARINPAL_MODE: optionalString.pipe(z.enum(["sandbox", "production"]).optional()).transform((v) => v ?? "sandbox"),
  ZARINPAL_BASE_URL: optionalString.pipe(z.string().url().optional()),
  // Customer sign-in (SMS one-time codes). AUTH_SECRET is required in production (src/lib/auth/crypto.ts).
  AUTH_SECRET: optionalString,
  SMS_PROVIDER: optionalString.pipe(z.enum(["console", "kavenegar", "smsir"]).optional()),
  SMS_BASE_URL: optionalString.pipe(z.string().url().optional()),
  KAVENEGAR_API_KEY: optionalString,
  KAVENEGAR_TEMPLATE: optionalString,
  SMSIR_API_KEY: optionalString,
  SMSIR_TEMPLATE_ID: optionalString,
  SMSIR_CODE_PARAM: optionalString,
});

type Parsed = z.infer<typeof schema>;
export type Env = Readonly<Omit<Parsed, "TRANSLATE_PROVIDER"> & { TRANSLATE_PROVIDER: "claude" | "none" }>;

let cached: Env | undefined;
let bad: Set<string> = new Set();

function parse(): Env {
  const res = schema.safeParse(process.env);
  let data: Parsed;
  if (res.success) {
    bad = new Set();
    data = res.data;
  } else {
    bad = new Set(res.error.issues.map((i) => String(i.path[0])));
    console.error(`env: invalid or missing variables: ${[...bad].join(", ")}`);
    for (const i of res.error.issues) console.error(`env: ${String(i.path[0])}: ${i.message}`);
    // Best-effort lenient values so unrelated features keep working.
    const e = process.env;
    data = {
      DATABASE_URL: e.DATABASE_URL ?? "",
      NEXT_PUBLIC_SITE_URL: undefined,
      ANTHROPIC_API_KEY: e.ANTHROPIC_API_KEY?.trim() || undefined,
      TRANSLATE_PROVIDER: undefined,
      TRANSLATE_MODEL: e.TRANSLATE_MODEL?.trim() || "claude-opus-5-5",
      TRANSLATE_DAILY_BUDGET_CALLS: 500,
      EBAY_CLIENT_ID: e.EBAY_CLIENT_ID?.trim() || undefined,
      EBAY_CLIENT_SECRET: e.EBAY_CLIENT_SECRET?.trim() || undefined,
      EBAY_OAUTH_TOKEN: e.EBAY_OAUTH_TOKEN?.trim() || undefined,
      ADMIN_TOKEN: e.ADMIN_TOKEN?.trim() || undefined,
      ZARINPAL_MERCHANT_ID: e.ZARINPAL_MERCHANT_ID?.trim() || undefined,
      ZARINPAL_MODE: e.ZARINPAL_MODE?.trim() === "production" ? "production" : "sandbox",
      ZARINPAL_BASE_URL: undefined,
      AUTH_SECRET: e.AUTH_SECRET?.trim() || undefined,
      SMS_PROVIDER: ["console", "kavenegar", "smsir"].includes(e.SMS_PROVIDER?.trim() ?? "")
        ? (e.SMS_PROVIDER!.trim() as "console" | "kavenegar" | "smsir")
        : undefined,
      SMS_BASE_URL: undefined,
      KAVENEGAR_API_KEY: e.KAVENEGAR_API_KEY?.trim() || undefined,
      KAVENEGAR_TEMPLATE: e.KAVENEGAR_TEMPLATE?.trim() || undefined,
      SMSIR_API_KEY: e.SMSIR_API_KEY?.trim() || undefined,
      SMSIR_TEMPLATE_ID: e.SMSIR_TEMPLATE_ID?.trim() || undefined,
      SMSIR_CODE_PARAM: e.SMSIR_CODE_PARAM?.trim() || undefined,
    };
  }
  return Object.freeze({
    ...data,
    TRANSLATE_PROVIDER: data.TRANSLATE_PROVIDER ?? (data.ANTHROPIC_API_KEY ? "claude" : "none"),
  });
}

/** Memoised parsed env. Never throws; logs bad keys once. */
export function getEnv(): Env {
  if (!cached) cached = parse();
  return cached;
}

/** Read a key that must be valid; throws only if that key failed validation. */
export function requireEnv<K extends keyof Env>(key: K): NonNullable<Env[K]> {
  const env = getEnv();
  const v = env[key];
  if (bad.has(String(key)) || v === undefined || v === "") {
    throw new Error(`Missing or invalid environment variable: ${String(key)}`);
  }
  return v as NonNullable<Env[K]>;
}

/** Lazy frozen view: property access parses on first use. */
export const env: Env = new Proxy({} as Env, {
  get: (_t, prop) => getEnv()[prop as keyof Env],
  has: (_t, prop) => prop in getEnv(),
  ownKeys: () => Reflect.ownKeys(getEnv()),
  getOwnPropertyDescriptor: (_t, prop) => ({
    enumerable: true,
    configurable: true,
    value: getEnv()[prop as keyof Env],
  }),
});
