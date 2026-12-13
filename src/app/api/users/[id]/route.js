import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { userUpdateSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth";
import { sameId } from "@/lib/serialize";
import User from "@/lib/models/User";
import Project from "@/lib/models/Project";
import Report from "@/lib/models/Report";
import Milestone from "@/lib/models/Milestone";

export const PATCH = route(async (request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const data = userUpdateSchema.parse(await readJson(request));
  const user = await User.findById(id);
  if (!user) throw notFound();

  const isSelf = sameId(admin._id, user._id);
  if (isSelf && (data.isActive === false || (data.role && data.role !== "ADMIN"))) {
    throw new ApiError(400, "CANNOT_CHANGE_SELF", "You cannot disable or demote your own account");
  }

  if (data.email && data.email !== user.email) {
    if (await User.exists({ email: data.email, _id: { $ne: user._id } })) {
      throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");
    }
    user.email = data.email;
  }
  if (data.name) user.name = data.name;
  if (data.role) user.role = data.role;
  if (data.phone !== undefined) user.phone = data.phone;
  if (data.company !== undefined) user.company = data.company;
  if (data.isActive !== undefined) user.isActive = data.isActive;
  if (data.password) user.passwordHash = await hashPassword(data.password);

  await user.save();
  return json({ user: user.toJSON() });
});

export const DELETE = route(async (_request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const user = await User.findById(id);
  if (!user) throw notFound();
  if (sameId(admin._id, user._id)) {
    throw new ApiError(400, "CANNOT_CHANGE_SELF", "You cannot delete your own account");
  }

  const inUse =
    (await Project.exists({ $or: [{ clientId: user._id }, { contractorId: user._id }, { advisorId: user._id }] })) ||
    (await Report.exists({ advisorId: user._id }));
  if (inUse) {
    throw new ApiError(409, "USER_IN_USE", "This user is linked to projects or reports. Disable the account instead.");
  }

  await Milestone.updateMany({ advisorId: user._id }, { $unset: { advisorId: 1 } });
  await user.deleteOne();
  return json({ ok: true });
});
