// Regenerates the logo files used by the app from the original logo artwork.
//
//   node scripts/brand-assets.mjs [path/to/logo.jpg]     (default: brand-src/salimni-logo-original.jpg)
//
// Outputs (proportions and colours are never changed, only cropped, scaled and made transparent):
//   public/brand/emblem.png        roof + cabinets + amber check, transparent
//   public/brand/wordmark-ar.png   the Arabic wordmark "سلّمني", transparent
//   public/brand/logo.png          full stacked logo (emblem above wordmark), transparent
//   src/app/icon.png, src/app/apple-icon.png, src/app/favicon.ico   browser and phone icons (white canvas)
//
// Uses `sharp`, which is installed together with Next.js.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./_shared.mjs";

const SRC = path.resolve(process.argv[2] || path.join(ROOT, "brand-src", "salimni-logo-original.jpg"));
const OUT = path.join(ROOT, "public", "brand");
const APP = path.join(ROOT, "src", "app");
fs.mkdirSync(OUT, { recursive: true });

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

// "Colour to alpha" against the white canvas: keeps anti-aliased edges smooth and solid colours exact.
const rgba = Buffer.alloc(W * H * 4);
for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  let a = Math.max(255 - r, 255 - g, 255 - b) / 255;
  a = a < 0.06 ? 0 : Math.min(1, a / 0.82); // drop JPEG noise, keep solid fills fully opaque
  if (a === 0) continue;
  const un = (c) => Math.max(0, Math.min(255, Math.round(255 - (255 - c) / a)));
  rgba[j] = un(r);
  rgba[j + 1] = un(g);
  rgba[j + 2] = un(b);
  rgba[j + 3] = Math.round(a * 255);
}

// Find the content bands (emblem, then wordmark) from fully transparent rows between them.
const rowHasInk = (y) => {
  for (let x = 0; x < W; x++) if (rgba[(y * W + x) * 4 + 3] > 40) return true;
  return false;
};
const bands = [];
for (let y = 0, start = -1, gap = 0; y <= H; y++) {
  const ink = y < H && rowHasInk(y);
  if (ink) {
    if (start < 0) start = y;
    gap = 0;
  } else if (start >= 0 && ++gap > 40) {
    bands.push([start, y - gap]);
    start = -1;
  } else if (start >= 0 && y === H) {
    bands.push([start, y]);
  }
}
if (bands.length < 2) throw new Error(`Expected emblem and wordmark, found ${bands.length} block(s)`);
const [emblemRows] = bands;
const wordRows = [bands[1][0], bands[bands.length - 1][1]];

function bbox([y0, y1]) {
  let x0 = W, x1 = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = 0; x < W; x++)
      if (rgba[(y * W + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}
const pad = (box, p) => ({
  left: Math.max(0, box.left - p),
  top: Math.max(0, box.top - p),
  width: Math.min(W - Math.max(0, box.left - p), box.width + 2 * p),
  height: Math.min(H - Math.max(0, box.top - p), box.height + 2 * p),
});

const base = () => sharp(rgba, { raw: { width: W, height: H, channels: 4 } });
const emblemBox = pad(bbox(emblemRows), 6);
const wordBox = pad(bbox(wordRows), 6);
const fullBox = pad(bbox([emblemRows[0], wordRows[1]]), 8);

const png = { compressionLevel: 9, palette: true, colours: 96, effort: 10 };
await base().extract(emblemBox).resize({ height: 256 }).png(png).toFile(path.join(OUT, "emblem.png"));
await base().extract(wordBox).resize({ height: 128 }).png(png).toFile(path.join(OUT, "wordmark-ar.png"));
await base().extract(fullBox).resize({ width: 720 }).png(png).toFile(path.join(OUT, "logo.png"));

// Icons: emblem centred on a white square with breathing room around the roofline.
async function iconPng(size, padding = 0.12, pngOpts = png) {
  const inner = Math.round(size * (1 - padding * 2));
  const emblem = await base().extract(emblemBox).resize({ width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
    .composite([{ input: emblem, gravity: "center" }])
    .ensureAlpha()
    .png(pngOpts)
    .toBuffer();
}
fs.writeFileSync(path.join(APP, "icon.png"), await iconPng(512));
fs.writeFileSync(path.join(APP, "apple-icon.png"), await iconPng(180, 0.1));

// favicon.ico holding 16, 32 and 48 px RGBA PNG images (strict ICO decoders like Turbopack require RGBA).
const sizes = [16, 32, 48];
const icoPng = { compressionLevel: 9, palette: false };
const images = await Promise.all(sizes.map((s) => iconPng(s, 0.04, icoPng)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt8(0, e + 2);
  header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
fs.writeFileSync(path.join(APP, "favicon.ico"), Buffer.concat([header, ...images]));

const ratio = (b) => (b.width / b.height).toFixed(4);
console.log(`emblem   ${emblemBox.width}x${emblemBox.height} (ratio ${ratio(emblemBox)}) -> public/brand/emblem.png`);
console.log(`wordmark ${wordBox.width}x${wordBox.height} (ratio ${ratio(wordBox)}) -> public/brand/wordmark-ar.png`);
console.log(`logo     ${fullBox.width}x${fullBox.height} (ratio ${ratio(fullBox)}) -> public/brand/logo.png`);
console.log("icons    src/app/icon.png, apple-icon.png, favicon.ico");
