import mongoose from "mongoose";
import { connectDB, getMongoUri } from "@/lib/db";
import { hasAuthSecret } from "@/lib/jwt";
import { getCurrentUser } from "@/lib/auth";
import { clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Quick check after deploying: open /api/health in the browser.
// Signed in as admin, it also shows the address the server sees for you (what the
// sign-in limits count by), to confirm the host passes on each visitor's own address.
export async function GET(request) {
  const isProd = process.env.NODE_ENV === "production";
  const checks = { app: "ok", database: "unknown", authSecret: hasAuthSecret() ? "set" : "MISSING" };
  if (!getMongoUri()) {
    checks.database = isProd ? "error" : "MONGODB_URI missing";
  } else {
    try {
      await connectDB();
      await mongoose.connection.db.admin().ping();
      checks.database = "ok";
    } catch (err) {
      console.error("[health] database check failed:", err);
      checks.database = isProd ? "error" : `error: ${err.message}`;
    }
  }
  const healthy = checks.database === "ok" && checks.authSecret === "set";
  if (healthy) {
    const user = await getCurrentUser().catch(() => null);
    if (user?.role === "ADMIN") checks.yourAddress = clientIp(request);
  }
  return Response.json(checks, { status: healthy ? 200 : 503 });
}
