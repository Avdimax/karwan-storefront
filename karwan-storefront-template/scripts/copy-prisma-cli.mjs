// Docker build helper: copies the Prisma CLI (the `prisma` package) and its full runtime dependency
// closure out of node_modules into <dest>/node_modules, so the slim runtime image can run
// `prisma migrate deploy` (Next's standalone output only contains @prisma/client, not the CLI).
// Deterministic: it copies exactly what `npm ci` installed from package-lock.json (including the
// platform's schema-engine binary downloaded by @prisma/engines' postinstall). No network.
//
//   node scripts/copy-prisma-cli.mjs /opt/prisma-cli
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dest = resolve(process.argv[2] ?? "");
if (!process.argv[2]) {
  console.error("usage: node scripts/copy-prisma-cli.mjs <dest-dir>");
  process.exit(2);
}
const out = join(dest, "node_modules");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/** Node-style lookup of `name` starting at `fromDir` (walks up through node_modules directories). */
function resolvePkg(name, fromDir) {
  let dir = fromDir;
  for (;;) {
    const cand = join(dir, "node_modules", name);
    if (existsSync(join(cand, "package.json"))) return realpathSync(cand);
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

const copied = new Map(); // package name -> source dir it was copied from
const seen = new Set(); // resolved source dirs already walked

function visit(name, fromDir, optional) {
  const src = resolvePkg(name, fromDir);
  if (!src) {
    if (optional) return;
    throw new Error(`cannot resolve "${name}" from ${fromDir}`);
  }
  if (seen.has(src)) return;
  seen.add(src);
  // Nested copy (a dependency living inside an already-copied package's own node_modules) comes along for free.
  const inCopied = [...copied.values()].some((c) => src.startsWith(c + sep));
  if (!inCopied) {
    if (copied.has(name)) throw new Error(`two different versions of "${name}" would collide: ${copied.get(name)} and ${src}`);
    cpSync(src, join(out, name), { recursive: true, dereference: true });
    copied.set(name, src);
  }
  const pkg = JSON.parse(readFileSync(join(src, "package.json"), "utf8"));
  for (const d of Object.keys(pkg.dependencies ?? {})) visit(d, src, false);
  for (const d of Object.keys(pkg.optionalDependencies ?? {})) visit(d, src, true);
}

visit("prisma", root, false);
console.log(`[copy-prisma-cli] copied ${copied.size} packages to ${out}: ${[...copied.keys()].join(", ")}`);
