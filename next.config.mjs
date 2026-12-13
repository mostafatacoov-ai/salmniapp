import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

function devOrigins() {
  if (process.env.NODE_ENV === "production") return [];
  const origins = new Set(["localhost", "127.0.0.1"]);
  for (const host of (process.env.ALLOWED_DEV_ORIGINS || "").split(",")) {
    if (host.trim()) origins.add(host.trim());
  }
  for (const list of Object.values(os.networkInterfaces())) {
    for (const iface of list || []) {
      if (iface.family === "IPv4" && !iface.internal) origins.add(iface.address);
    }
  }
  return [...origins];
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained server in .next/standalone (what Hostinger's Node.js hosting runs).
  output: "standalone",
  outputFileTracingRoot: ROOT,
  poweredByHeader: false,
  reactStrictMode: true,
  ...(process.env.NODE_ENV !== "production" ? { allowedDevOrigins: devOrigins() } : {}),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // Per-user answers: a shared cache must never store them.
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
