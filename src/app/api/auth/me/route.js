import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { profileSchema } from "@/lib/validation";
import { hashPassword, startSession, verifyPassword } from "@/lib/auth";
import User from "@/lib/models/User";

export const GET = route(async () => {
  const user = await requireApiUser();
  return json({ user });
});

export const PATCH = route(async (request) => {
  const me = await requireApiUser();
  const data = profileSchema.parse(await readJson(request));
  const user = await User.findById(me._id).select("+passwordHash");
  if (!user) throw notFound();

  let refreshSession = false;
  if (data.name && data.name !== user.name) {
    user.name = data.name;
    refreshSession = true;
  }
  if (data.phone !== undefined) user.phone = data.phone;
  if (data.company !== undefined) user.company = data.company;

  if (data.newPassword) {
    if (!(await verifyPassword(data.currentPassword || "", user.passwordHash))) {
      throw new ApiError(400, "WRONG_PASSWORD", "Current password is incorrect");
    }
    user.passwordHash = await hashPassword(data.newPassword);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    refreshSession = true;
  }

  await user.save();
  if (refreshSession) await startSession(user);
  return json({ user: user.toJSON() });
});
