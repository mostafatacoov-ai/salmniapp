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

  // Refuse to silently overwrite or promote an existing user account.
  if (await User.exists({ email: data.email })) {
    throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
  }

  const passwordHash = await hashPassword(data.password);
  // Re-check immediately before inserting to narrow TOCTOU window, then verify we are the only active admin.
  if (!(await setupNeeded())) throw new ApiError(403, "SETUP_DONE", "Setup is already complete");

  let user;
  try {
    user = await User.create({
      name: data.name,
      email: data.email,
      role: "ADMIN",
      isActive: true,
      passwordHash,
      lastLoginAt: new Date(),
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
    }
    throw err;
  }

  // If a concurrent setup request won the race, roll back the duplicate admin.
  const otherAdmin = await User.exists({
    _id: { $ne: user._id },
    role: "ADMIN",
    isActive: true,
    passwordHash: { $exists: true, $nin: [null, ""] },
  });
  if (otherAdmin) {
    await user.deleteOne();
    throw new ApiError(403, "SETUP_DONE", "Setup is already complete");
  }

  await startSession(user);
  return json({ user: user.toJSON(), redirect: roleHome(lang, "ADMIN") }, { status: 201 });
});
