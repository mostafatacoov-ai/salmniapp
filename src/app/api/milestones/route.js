import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { milestoneCreateSchema } from "@/lib/validation";
import { listMilestones } from "@/lib/data";
import { MILESTONE_STATUSES } from "@/lib/constants";
import Project from "@/lib/models/Project";
import Milestone from "@/lib/models/Milestone";

export const GET = route(async (request) => {
  const user = await requireApiUser();
  const status = request.nextUrl.searchParams.get("status");
  const statuses = status ? status.split(",").filter((s) => MILESTONE_STATUSES.includes(s)) : undefined;
  return json({ milestones: await listMilestones(user, { statuses }) });
});

export const POST = route(async (request) => {
  await requireApiUser("ADMIN");
  const data = milestoneCreateSchema.parse(await readJson(request));
  const project = await Project.findById(data.projectId).select("_id status");
  if (!project) throw notFound();
  if (project.status === "CANCELLED") {
    throw new ApiError(400, "INVALID_STATE", "Cannot add stages to a cancelled project");
  }

  const last = await Milestone.findOne({ projectId: project._id }).sort({ orderIndex: -1 }).select("orderIndex").lean();
  const milestone = await Milestone.create({ ...data, orderIndex: last ? last.orderIndex + 1 : 0 });

  // A new phase means the project is not finished anymore.
  if (project.status === "COMPLETED") {
    project.status = "IN_PROGRESS";
    project.completedAt = undefined;
    await project.save();
  }
  return json({ milestone: milestone.toJSON() }, { status: 201 });
});
