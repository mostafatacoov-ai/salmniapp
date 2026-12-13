import { ApiError, json, readJson, route } from "@/lib/api";
import { setupSchema } from "@/lib/validation";
import { hashPassword, roleHome, startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import User from "@/lib/models/User";

// First-run setup: creates the first admin account.
// Only works while there is no active admin that can sign in.
async function setupNeeded() {
  const admin = await User.exists({ role: "ADMIN", isActive: true, passwordHash: { $exists: true, $nin: [null, ""] } });
  return !admin;
}

export const GET = route(async () => json({ needed: await setupNeeded() }));

export const POST = route(async (request) => {
  if (!(await setupNeeded())) throw new ApiError(403, "SETUP_DONE", "Setup is already complete");
  if (!rateLimit(`setup:${clientIp(request)}`, { limit: 10 })) throw new ApiError(429, "RATE_LIMITED");

  const body = await readJson(request);
  const data = setupSchema.parse(body);
  const lang = body.lang === "en" ? "en" : "ar";

  const passwordHash = await hashPassword(data.password);
  const user = await User.findOneAndUpdate(
    { email: data.email },
    { $set: { name: data.name, role: "ADMIN", isActive: true, passwordHash, lastLoginAt: new Date() } },
    { upsert: true, returnDocument: "after" }
  );
  await startSession(user);

  return json({ user: user.toJSON(), redirect: roleHome(lang, "ADMIN") }, { status: 201 });
});
