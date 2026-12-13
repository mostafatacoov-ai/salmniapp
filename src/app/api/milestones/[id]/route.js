import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { milestoneUpdateSchema } from "@/lib/validation";
import { assertPersonRole } from "@/lib/people";
import { logActivity } from "@/lib/activity";
import { deleteFiles } from "@/lib/files";
import { sameId } from "@/lib/serialize";
import Milestone from "@/lib/models/Milestone";
import Project from "@/lib/models/Project";
import Report from "@/lib/models/Report";
import Activity from "@/lib/models/Activity";

async function syncProjectCompletion(project, actor) {
  if (!project) return;
  const total = await Milestone.countDocuments({ projectId: project._id });
  const unapproved = await Milestone.countDocuments({ projectId: project._id, status: { $ne: "APPROVED" } });

  if (project.status === "IN_PROGRESS" && total > 0 && unapproved === 0) {
    project.status = "COMPLETED";
    project.completedAt = new Date();
    await project.save();
    await logActivity({ type: "PROJECT_COMPLETED", project, actor });
  } else if (project.status === "COMPLETED" && unapproved > 0) {
    project.status = "IN_PROGRESS";
    project.completedAt = undefined;
    await project.save();
  }
}

export const PATCH = route(async (request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const data = milestoneUpdateSchema.parse(await readJson(request));
  const milestone = await Milestone.findById(id);
  if (!milestone) throw notFound();
  const project = await Project.findById(milestone.projectId);
  if (!project) throw notFound();

  if (data.move) {
    const neighbour = await Milestone.findOne({
      projectId: milestone.projectId,
      orderIndex: data.move === "up" ? { $lt: milestone.orderIndex } : { $gt: milestone.orderIndex },
    }).sort({ orderIndex: data.move === "up" ? -1 : 1 });
    if (neighbour) {
      const a = milestone.orderIndex;
      milestone.orderIndex = neighbour.orderIndex;
      neighbour.orderIndex = a;
      await neighbour.save();
    }
  }

  if (data.title) milestone.title = data.title;
  if (data.description !== undefined) milestone.description = data.description;
  if (data.dueDate !== undefined) milestone.dueDate = data.dueDate;

  let statusChanged = false;
  if (data.status && data.status !== milestone.status) {
    milestone.status = data.status;
    milestone.approvedAt = data.status === "APPROVED" ? new Date() : undefined;
    if (data.status !== "READY_FOR_INSPECTION") milestone.scheduledFor = undefined;
    statusChanged = true;
  }

  const assigningSchedule = (data.advisorId !== undefined && data.advisorId !== null) || (data.scheduledFor !== undefined && data.scheduledFor !== null);
  if (assigningSchedule && (project.status !== "IN_PROGRESS" || !["READY_FOR_INSPECTION", "FIX_REQUIRED"].includes(milestone.status))) {
    throw new ApiError(400, "INVALID_STATE", "Only active stages awaiting inspection can be scheduled");
  }

  const scheduleChanged =
    (data.advisorId !== undefined && !sameId(data.advisorId, milestone.advisorId)) ||
    (data.scheduledFor !== undefined && (data.scheduledFor?.getTime() ?? null) !== (milestone.scheduledFor?.getTime() ?? null));

  if (data.advisorId !== undefined) {
    if (data.advisorId && !sameId(data.advisorId, milestone.advisorId)) {
      await assertPersonRole(data.advisorId, "ADVISOR");
    }
    milestone.advisorId = data.advisorId;
    if (!data.advisorId) milestone.scheduledFor = undefined;
  }
  if (data.scheduledFor !== undefined) milestone.scheduledFor = data.scheduledFor;

  await milestone.save();

  if (scheduleChanged && milestone.advisorId) {
    await logActivity({ type: "INSPECTION_SCHEDULED", project, milestone, actor: admin });
  }
  if (statusChanged) {
    await syncProjectCompletion(project, admin);
  }
  return json({ milestone: milestone.toJSON() });
});

export const DELETE = route(async (_request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const milestone = await Milestone.findById(id);
  if (!milestone) throw notFound();
  const project = await Project.findById(milestone.projectId);

  const reports = await Report.find({ milestoneId: milestone._id }).select("photos").lean();
  await Promise.all([
    Report.deleteMany({ milestoneId: milestone._id }),
    Activity.deleteMany({ milestoneId: milestone._id }),
  ]);
  await deleteFiles(reports.flatMap((r) => r.photos.map((p) => p.fileId)));
  await milestone.deleteOne();
  await syncProjectCompletion(project, admin);
  return json({ ok: true });
});
