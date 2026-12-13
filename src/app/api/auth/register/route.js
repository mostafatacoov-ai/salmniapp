import { ApiError, json, readJson, route } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { hashPassword, roleHome, startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { logActivity } from "@/lib/activity";
import User from "@/lib/models/User";

// Public sign-up creates CLIENT accounts only. Staff, contractors and advisors are added by an admin.
export const POST = route(async (request) => {
  const settings = await getSettings();
  if (!settings.allowClientSignup) throw new ApiError(403, "SIGNUP_DISABLED", "Sign-up is closed");

  if (!rateLimit(`register:${clientIp(request)}`, { limit: 5, windowMs: 60 * 60 * 1000 })) {
    throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Try again later.");
  }

  const body = await readJson(request);
  const data = registerSchema.parse(body);
  const lang = body.lang === "en" ? "en" : "ar";

  if (await User.exists({ email: data.email })) {
    throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
  }

  let user;
  try {
    user = await User.create({
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: "CLIENT",
      passwordHash: await hashPassword(data.password),
      lastLoginAt: new Date(),
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
    }
    throw err;
  }
  await startSession(user);
  // Shows on the admin dashboard so someone follows up with the new client.
  await logActivity({ type: "CLIENT_SIGNED_UP", actor: user });

  return json({ user: user.toJSON(), redirect: roleHome(lang, user.role) }, { status: 201 });
});
