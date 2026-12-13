import { ApiError, json, readJson, route } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { roleHome, startSession, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import User from "@/lib/models/User";

export const POST = route(async (request) => {
  const body = await readJson(request);
  const { email, password } = loginSchema.parse(body);
  const lang = body.lang === "en" ? "en" : "ar";

  // Counts every attempt; a successful sign-in clears the counter, so only failures add up.
  const limitKey = `login:${clientIp(request)}:${email}`;
  if (!rateLimit(limitKey, { limit: 8 })) {
    throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Try again in a few minutes.");
  }

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Wrong email or password");
  }
  if (!user.isActive) throw new ApiError(403, "ACCOUNT_DISABLED", "This account is disabled");

  resetRateLimit(limitKey);
  user.lastLoginAt = new Date();
  await user.save();
  await startSession(user);

  return json({ user: user.toJSON(), redirect: roleHome(lang, user.role) });
});
