import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { userUpdateSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth";
import { sameId } from "@/lib/serialize";
import User from "@/lib/models/User";
import Project from "@/lib/models/Project";
import Report from "@/lib/models/Report";
import Milestone from "@/lib/models/Milestone";
import { deleteFiles } from "@/lib/files";
import ProjectRequest from "@/lib/models/ProjectRequest";
import Activity from "@/lib/models/Activity";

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
  if (data.role && data.role !== user.role) {
    const inUse =
      (await Project.exists({ $or: [{ clientId: user._id }, { contractorId: user._id }, { advisorId: user._id }] })) ||
      (await Report.exists({ advisorId: user._id })) ||
      (await Milestone.exists({ advisorId: user._id }));
    if (inUse) {
      throw new ApiError(409, "USER_IN_USE", "Cannot change the role of a user linked to projects, inspections, or reports.");
    }
    user.role = data.role;
  }
  if (data.phone !== undefined) user.phone = data.phone;
  if (data.company !== undefined) user.company = data.company;

  const beingDeactivated = data.isActive === false && user.isActive;
  if (data.isActive !== undefined) user.isActive = data.isActive;
  if (data.password) {
    user.passwordHash = await hashPassword(data.password);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }

  await user.save();

  // Unassign deactivated advisors from waiting inspections so they return to the unassigned queue.
  if (beingDeactivated && user.role === "ADVISOR") {
    await Milestone.updateMany(
      { advisorId: user._id, status: "READY_FOR_INSPECTION" },
      { $unset: { advisorId: 1, scheduledFor: 1 } }
    );
  }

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

  await Milestone.updateMany({ advisorId: user._id }, { $unset: { advisorId: 1, scheduledFor: 1 } });
  // Their open or declined project requests (and attached contracts) go with the account.
  const requests = await ProjectRequest.find({ clientId: user._id }).select("contract").lean();
  await deleteFiles(requests.map((r) => r.contract?.fileId));
  await ProjectRequest.deleteMany({ clientId: user._id });
  // Their sign-up and request entries in the activity feed (no project) go too.
  await Activity.deleteMany({ actorId: user._id, projectId: null });
  await user.deleteOne();
  return json({ ok: true });
});
