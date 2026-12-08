// Resolves and validates the PostgreSQL database used by the e2e suite.
//
// SAFETY: the e2e run DROPS and recreates the target schema. Therefore the database
// name must contain "e2e"; anything else is refused before a connection is opened.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { userInfo } from "node:os";

function dotenvDatabaseUrl(root) {
  const f = join(root, ".env");
  if (!existsSync(f)) return undefined;
  const m = readFileSync(f, "utf8").match(/^DATABASE_URL\s*=\s*(.+)$/m);
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : undefined;
}

/** E2E_DATABASE_URL, else DATABASE_URL (env or .env) pointed at database `karwan_e2e`, else local default. */
export function resolveE2eDatabaseUrl(root) {
  const explicit = process.env.E2E_DATABASE_URL?.trim();
  if (explicit) return explicit;
  const base = process.env.DATABASE_URL?.trim() || dotenvDatabaseUrl(root);
  if (base && /^postgres(ql)?:\/\//i.test(base)) {
    const u = new URL(base);
    u.pathname = "/karwan_e2e";
    return u.toString();
  }
  return `postgresql://${encodeURIComponent(userInfo().username)}@localhost:5432/karwan_e2e?schema=public`;
}

/** Parses the URL and throws unless it is a postgres URL whose database name contains "e2e". */
export function assertE2eUrl(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    throw new Error("[e2e] E2E_DATABASE_URL is not a valid URL");
  }
  if (!/^postgres(ql)?:$/.test(u.protocol)) throw new Error("[e2e] E2E_DATABASE_URL must be a postgres:// URL");
  const name = decodeURIComponent(u.pathname.replace(/^\//, ""));
  if (!name || !name.toLowerCase().includes("e2e")) {
    throw new Error(`[e2e] refusing to run: database name "${name}" does not contain "e2e" (the e2e run wipes its database)`);
  }
  const schema = u.searchParams.get("schema") ?? "public";
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(schema)) throw new Error(`[e2e] unsupported schema name "${schema}"`);
  if (!/^[A-Za-z0-9_$-]+$/.test(name)) throw new Error(`[e2e] unsupported database name "${name}"`);
  return { name, schema, host: `${u.hostname}:${u.port || 5432}` };
}
