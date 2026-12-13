// `npm start`: run the production server built by `npm run build`.
// Loads .env (if present) without overriding variables set by the host, e.g. Hostinger's hPanel.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { ROOT, loadEnv } from "./_shared.mjs";

loadEnv();
process.env.NODE_ENV = "production";
// Some hosts set HOSTNAME to the machine name; listen on every interface unless told otherwise.
if (!process.env.LISTEN_HOST) process.env.HOSTNAME = "0.0.0.0";
else process.env.HOSTNAME = process.env.LISTEN_HOST;

const server = path.join(ROOT, ".next", "standalone", "server.js");
if (fs.existsSync(server)) {
  await import(pathToFileURL(server).href);
} else if (fs.existsSync(path.join(ROOT, ".next"))) {
  const bin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  spawn(process.execPath, [bin, "start", ...process.argv.slice(2)], { stdio: "inherit", cwd: ROOT }).on("exit", (code) =>
    process.exit(code ?? 0)
  );
} else {
  console.error("No build found. Run `npm run build` first.");
  process.exit(1);
}
