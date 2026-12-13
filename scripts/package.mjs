// Creates dist/salimni-deploy.zip: the source you upload to Hostinger (Node.js app).
// Leaves out node_modules, .next, dist and every .env file (secrets go in hPanel, not in the zip).
//
//   npm run package
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { ROOT } from "./_shared.mjs";

const INCLUDE = [
  "package.json",
  "package-lock.json",
  "next.config.mjs",
  "postcss.config.mjs",
  "jsconfig.json",
  "eslint.config.mjs",
  ".gitignore",
  ".env.example",
  "README.md",
  "DEPLOY.md",
  "public",
  "src",
  "scripts",
];
const SKIP_NAMES = new Set(["node_modules", ".next", "dist", ".git", ".DS_Store", "Thumbs.db"]);
const isEnvFile = (name) => name.startsWith(".env") && name !== ".env.example";

function collect(rel, out) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return;
  const stat = fs.statSync(abs);
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(abs).sort()) {
      if (SKIP_NAMES.has(name) || isEnvFile(name)) continue;
      collect(path.posix.join(rel, name), out);
    }
  } else if (!isEnvFile(path.basename(rel))) {
    out.push({ rel, abs, mtime: stat.mtime });
  }
}

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dosDateTime(d) {
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  return { time, date };
}

function buildZip(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const data = fs.readFileSync(f.abs);
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const name = Buffer.from(f.rel, "utf8");
    const crc = crc32(data);
    const { time, date } = dosDateTime(f.mtime);
    const method = useDeflate ? 8 : 0;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, name, body);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(0x031e, 4); // made by: Unix, v3.0
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(method, 10);
    cen.writeUInt16LE(time, 12);
    cen.writeUInt16LE(date, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(body.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(name.length, 28);
    cen.writeUInt32LE(((0o100644 << 16) >>> 0), 38); // -rw-r--r--
    cen.writeUInt32LE(offset, 42);
    central.push(cen, name);

    offset += local.length + name.length + body.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, centralBuf, end]);
}

const files = [];
for (const rel of INCLUDE) collect(rel, files);
if (!files.some((f) => f.rel === "package-lock.json")) {
  console.warn("Warning: package-lock.json not found. Run `npm install` first so Hostinger installs the same versions.");
}

const outDir = path.join(ROOT, "dist");
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "salimni-deploy.zip");
fs.writeFileSync(outFile, buildZip(files));
const size = (fs.statSync(outFile).size / 1024).toFixed(0);
console.log(`Created dist/salimni-deploy.zip (${files.length} files, ${size} KB).`);
console.log("Upload it in hPanel → Websites → your Node.js app → Deploy (see DEPLOY.md).");
