// Generates PWA / Apple icons from an inline SVG using sharp (bundled via Next).
// Run: node scripts/generate-icons.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "icons");

// Standard icon: saffron rounded tile on lapis with a white caravan arch + "K".
const standardSvg = (size) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#16233F"/>
  <rect x="56" y="56" width="400" height="400" rx="88" fill="#D9A441"/>
  <path d="M160 388V214a96 96 0 0 1 192 0v174" fill="none" stroke="#FFFFFF" stroke-width="40" stroke-linecap="round"/>
  <path d="M212 388V236a44 44 0 0 1 88 0v152" fill="none" stroke="#16233F" stroke-width="22" stroke-linecap="round"/>
  <rect x="140" y="384" width="232" height="30" rx="15" fill="#FFFFFF"/>
</svg>`;

// Maskable: full-bleed lapis background, mark inside the 80% safe zone.
const maskableSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#16233F"/>
  <g transform="translate(256 256) scale(0.7) translate(-256 -256)">
    <rect x="56" y="56" width="400" height="400" rx="88" fill="#D9A441"/>
    <path d="M160 388V214a96 96 0 0 1 192 0v174" fill="none" stroke="#FFFFFF" stroke-width="40" stroke-linecap="round"/>
    <path d="M212 388V236a44 44 0 0 1 88 0v152" fill="none" stroke="#16233F" stroke-width="22" stroke-linecap="round"/>
    <rect x="140" y="384" width="232" height="30" rx="15" fill="#FFFFFF"/>
  </g>
</svg>`;

// Apple touch icon: iOS applies its own rounding, so use a square full-bleed tile.
const appleSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#16233F"/>
  <rect x="56" y="56" width="400" height="400" rx="88" fill="#D9A441"/>
  <path d="M160 388V214a96 96 0 0 1 192 0v174" fill="none" stroke="#FFFFFF" stroke-width="40" stroke-linecap="round"/>
  <path d="M212 388V236a44 44 0 0 1 88 0v152" fill="none" stroke="#16233F" stroke-width="22" stroke-linecap="round"/>
  <rect x="140" y="384" width="232" height="30" rx="15" fill="#FFFFFF"/>
</svg>`;

const jobs = [
  { file: "icon-192.png", svg: standardSvg(192), size: 192 },
  { file: "icon-512.png", svg: standardSvg(512), size: 512 },
  { file: "maskable-512.png", svg: maskableSvg, size: 512 },
  { file: "apple-touch-icon.png", svg: appleSvg, size: 180 },
];

await mkdir(outDir, { recursive: true });
for (const job of jobs) {
  await sharp(Buffer.from(job.svg))
    .resize(job.size, job.size)
    .png()
    .toFile(join(outDir, job.file));
  console.log(`wrote public/icons/${job.file} (${job.size}px)`);
}
