import mongoose from "mongoose";
import { connectDB, getMongoUri } from "@/lib/db";
import { hasAuthSecret } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// Quick check after deploying: open /api/health in the browser.
export async function GET() {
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
  return Response.json(checks, { status: healthy ? 200 : 503 });
}
