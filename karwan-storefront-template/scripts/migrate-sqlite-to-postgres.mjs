// One-shot / re-runnable import of the legacy SQLite database into PostgreSQL.
//
//   npm run db:import-sqlite                      # db/custom.db -> $DATABASE_URL
//   node scripts/migrate-sqlite-to-postgres.mjs path/to/other.db
//
// - Reads every model of prisma/schema.prisma from the SQLite file with the `sqlite3` CLI
//   (must be on PATH; no npm dependency) and UPSERTs it through the Prisma client, so the
//   script can be run repeatedly (existing rows are overwritten with the SQLite values;
//   rows that exist only in Postgres are left alone).
// - Primary keys are preserved; sequences of autoincrement ids are advanced afterwards.
// - SQLite stores Prisma DateTime as epoch milliseconds (integer) and booleans as 0/1;
//   both are converted using the field types from the Prisma schema (DMMF).
// - Exits non-zero if any table's row count differs between SQLite and Postgres.
// - The SQLite file is only ever opened for reading.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

const sqlitePath = resolve(process.argv[2] ?? "db/custom.db");
if (!existsSync(sqlitePath)) {
  console.error(`SQLite file not found: ${sqlitePath}`);
  process.exit(1);
}

const url = process.env.DATABASE_URL ?? "";
if (!/^postgres(ql)?:\/\//i.test(url)) {
  console.error("DATABASE_URL must be a postgres:// or postgresql:// URL (set it in .env or the environment).");
  process.exit(1);
}
const dbName = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
console.log(`source: ${sqlitePath}\ntarget: ${dbName} @ ${new URL(url).host}`);

function sqlite(sql) {
  // -readonly: guarantee we never modify the backup file.
  const r = spawnSync("sqlite3", ["-readonly", "-json", sqlitePath, sql], { encoding: "utf8", maxBuffer: 1 << 30 });
  if (r.error) throw new Error(`cannot run sqlite3 CLI: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`sqlite3 failed for "${sql}": ${r.stderr}`);
  const out = r.stdout.trim();
  return out ? JSON.parse(out) : [];
}

function convert(field, v) {
  if (v === null || v === undefined) return null;
  switch (field.type) {
    case "DateTime": {
      const d = typeof v === "number" || /^-?\d+(\.\d+)?$/.test(String(v)) ? new Date(Number(v)) : new Date(String(v));
      if (Number.isNaN(d.getTime())) throw new Error(`bad datetime ${JSON.stringify(v)} in ${field.name}`);
      return d;
    }
    case "Boolean":
      return v === true || v === 1 || v === "1" || String(v).toLowerCase() === "true";
    case "Int":
      return Number(v);
    case "Float":
      return Number(v);
    case "BigInt":
      return BigInt(v);
    case "Json":
      return typeof v === "string" ? JSON.parse(v) : v;
    default:
      return String(v);
  }
}

const prisma = new PrismaClient();
const models = Prisma.dmmf.datamodel.models;

// Parents before children (OrderEvent references Order).
const deps = (m) => m.fields.filter((f) => f.kind === "object" && f.relationFromFields?.length).map((f) => f.type);
const ordered = [];
const seen = new Set();
const visit = (m) => {
  if (seen.has(m.name)) return;
  seen.add(m.name);
  for (const d of deps(m)) visit(models.find((x) => x.name === d));
  ordered.push(m);
};
models.forEach(visit);

const existing = new Set(sqlite("select name from sqlite_master where type='table'").map((r) => r.name));
const report = [];

try {
  for (const model of ordered) {
    const scalars = model.fields.filter((f) => f.kind === "scalar");
    const idFields = model.primaryKey ? model.primaryKey.fields : scalars.filter((f) => f.isId).map((f) => f.name);
    const delegate = prisma[model.name[0].toLowerCase() + model.name.slice(1)];
    const rows = existing.has(model.name) ? sqlite(`select * from "${model.name}"`) : [];

    for (let i = 0; i < rows.length; i += 100) {
      await prisma.$transaction(
        rows.slice(i, i + 100).map((row) => {
          const data = {};
          for (const f of scalars) if (f.name in row) data[f.name] = convert(f, row[f.name]);
          const where =
            idFields.length === 1
              ? { [idFields[0]]: data[idFields[0]] }
              : { [model.primaryKey.name ?? idFields.join("_")]: Object.fromEntries(idFields.map((k) => [k, data[k]])) };
          return delegate.upsert({ where, create: data, update: data });
        })
      );
    }

    // Advance the sequence of autoincrement ids so new inserts do not collide with imported ids.
    const auto = scalars.find((f) => f.isId && f.hasDefaultValue && f.default?.name === "autoincrement");
    if (auto) {
      const t = `"${model.name}"`;
      const c = `"${auto.name}"`;
      await prisma.$executeRawUnsafe(
        `SELECT setval(pg_get_serial_sequence('${t}', '${auto.name}'), COALESCE((SELECT MAX(${c}) FROM ${t}), 1), (SELECT MAX(${c}) FROM ${t}) IS NOT NULL)`
      );
    }

    const pgCount = await delegate.count();
    const sqCount = existing.has(model.name) ? Number(sqlite(`select count(*) as n from "${model.name}"`)[0].n) : 0;
    report.push({ table: model.name, sqlite: sqCount, postgres: pgCount, ok: pgCount === sqCount });
  }
} finally {
  await prisma.$disconnect();
}

console.table(report);
if (report.some((r) => !r.ok)) {
  console.error("Row counts differ for at least one table (rows that exist only in Postgres also cause this).");
  process.exit(2);
}
console.log("import complete: all row counts match");
