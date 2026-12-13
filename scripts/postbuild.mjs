// Runs automatically after `npm run build`.
// The standalone server does not include `public/` and `.next/static/`; copy them in so
// `.next/standalone` is a complete, runnable app on any host.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./_shared.mjs";

const standalone = path.join(ROOT, ".next", "standalone");
if (!fs.existsSync(path.join(standalone, "server.js"))) {
  console.log("postbuild: no standalone output, nothing to copy.");
  process.exit(0);
}

const copy = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
};
copy(path.join(ROOT, "public"), path.join(standalone, "public"));
copy(path.join(ROOT, ".next", "static"), path.join(standalone, ".next", "static"));
console.log("postbuild: copied public/ and .next/static into .next/standalone");
