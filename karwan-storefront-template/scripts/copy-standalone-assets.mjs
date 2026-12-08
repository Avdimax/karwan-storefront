// Next's standalone output does not include .next/static or public/ (they are meant for a CDN).
// This copies them next to server.js so the standalone server can serve everything itself.
// Portable replacement for `cp -r` (works on Windows, and does not nest when re-run).
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = process.env.NEXT_DIST_DIR ?? ".next";
const standalone = join(root, dist, "standalone");
if (!existsSync(join(standalone, "server.js"))) {
  console.error(`[copy-standalone-assets] ${standalone}/server.js not found: run \`next build\` with output: "standalone" first.`);
  process.exit(1);
}
const jobs = [
  [join(root, dist, "static"), join(standalone, dist, "static")],
  [join(root, "public"), join(standalone, "public")],
];
for (const [from, to] of jobs) {
  if (!existsSync(from)) continue;
  rmSync(to, { recursive: true, force: true });
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
  console.log(`[copy-standalone-assets] ${from.replace(root + "/", "")} -> ${to.replace(root + "/", "")}`);
}
