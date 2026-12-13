import { json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { milestoneUpdateSchema } from "@/lib/validation";
import { assertPersonRole } from "@/lib/people";
import { logActivity } from "@/lib/activity";
import { deleteFiles } from "@/lib/files";
import { sameId } from "@/lib/serialize";
import Milestone from "@/lib/models/Milestone";
import Project from "@/lib/models/Project";
import Report from "@/lib/models/Report";

export const PATCH = route(async (request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const data = milestoneUpdateSchema.parse(await readJson(request));
  const milestone = await Milestone.findById(id);
  if (!milestone) throw notFound();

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
  if (data.status) {
    milestone.status = data.status;
    milestone.approvedAt = data.status === "APPROVED" ? new Date() : undefined;
  }

  const scheduleChanged =
    (data.advisorId !== undefined && !sameId(data.advisorId, milestone.advisorId)) ||
    (data.scheduledFor !== undefined && (data.scheduledFor?.getTime() ?? null) !== (milestone.scheduledFor?.getTime() ?? null));
  if (data.advisorId !== undefined) {
    await assertPersonRole(data.advisorId, "ADVISOR");
    milestone.advisorId = data.advisorId;
  }
  if (data.scheduledFor !== undefined) milestone.scheduledFor = data.scheduledFor;

  await milestone.save();

  if (scheduleChanged && milestone.advisorId) {
    const project = await Project.findById(milestone.projectId).select("title").lean();
    await logActivity({ type: "INSPECTION_SCHEDULED", project, milestone, actor: admin });
  }
  return json({ milestone: milestone.toJSON() });
});

export const DELETE = route(async (_request, { params }) => {
  await requireApiUser("ADMIN");
  const { id } = await params;
  const milestone = await Milestone.findById(id);
  if (!milestone) throw notFound();

  const reports = await Report.find({ milestoneId: milestone._id }).select("photos").lean();
  await Report.deleteMany({ milestoneId: milestone._id });
  await deleteFiles(reports.flatMap((r) => r.photos.map((p) => p.fileId)));
  await milestone.deleteOne();
  return json({ ok: true });
});
