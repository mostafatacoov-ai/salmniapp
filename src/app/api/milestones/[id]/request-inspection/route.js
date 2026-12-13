import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { requestInspectionSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";
import { sameId } from "@/lib/serialize";
import Milestone from "@/lib/models/Milestone";
import Project from "@/lib/models/Project";
import User from "@/lib/models/User";

// Contractor says a phase is finished (or a defect is fixed) and asks for an inspection.
export const POST = route(async (request, { params }) => {
  const user = await requireApiUser("CONTRACTOR", "ADMIN");
  const { id } = await params;
  const { note } = requestInspectionSchema.parse(await readJson(request));

  const milestone = await Milestone.findById(id);
  if (!milestone) throw notFound();
  const project = await Project.findById(milestone.projectId);
  if (!project) throw notFound();
  if (user.role === "CONTRACTOR" && !sameId(project.contractorId, user._id)) throw notFound();

  if (project.status === "PENDING_FEE") {
    throw new ApiError(400, "FEE_UNPAID", "Inspections start once the project is active (advisory fee paid).");
  }
  if (project.status !== "IN_PROGRESS") {
    throw new ApiError(400, "INVALID_STATE", "Inspections can only be requested on active projects");
  }
  if (!["PENDING", "FIX_REQUIRED"].includes(milestone.status)) {
    throw new ApiError(400, "INVALID_STATE", "This phase cannot be sent for inspection right now");
  }

  const isRecheck = milestone.status === "FIX_REQUIRED";
  milestone.status = "READY_FOR_INSPECTION";
  milestone.requestedAt = new Date();
  milestone.contractorNote = note;
  milestone.scheduledFor = undefined;

  // If the previously assigned advisor was deactivated or deleted, return this stage to the unassigned queue.
  if (milestone.advisorId) {
    const activeAdvisor = await User.exists({ _id: milestone.advisorId, role: "ADVISOR", isActive: true });
    if (!activeAdvisor) milestone.advisorId = undefined;
  }

  await milestone.save();

  await logActivity({ type: isRecheck ? "REINSPECTION_REQUESTED" : "INSPECTION_REQUESTED", project, milestone, actor: user });
  return json({ milestone: milestone.toJSON() });
});
