import { json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { projectUpdateSchema } from "@/lib/validation";
import { getProjectDetail } from "@/lib/data";
import { assertPersonRole, feeFor } from "@/lib/people";
import { logActivity } from "@/lib/activity";
import { deleteFiles } from "@/lib/files";
import Project from "@/lib/models/Project";
import Milestone from "@/lib/models/Milestone";
import Report from "@/lib/models/Report";
import Activity from "@/lib/models/Activity";

export const GET = route(async (_request, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const detail = await getProjectDetail(user, id);
  if (!detail) throw notFound();
  return json(detail);
});

export const PATCH = route(async (request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const data = projectUpdateSchema.parse(await readJson(request));
  const project = await Project.findById(id);
  if (!project) throw notFound();

  if (data.clientId) await assertPersonRole(data.clientId, "CLIENT");
  if (data.contractorId) await assertPersonRole(data.contractorId, "CONTRACTOR");
  if (data.advisorId) await assertPersonRole(data.advisorId, "ADVISOR");

  for (const key of ["title", "description", "location", "address", "clientId", "startDate", "expectedEndDate"]) {
    if (data[key] !== undefined) project[key] = data[key];
  }
  if (data.contractorId !== undefined) project.contractorId = data.contractorId;
  if (data.advisorId !== undefined) project.advisorId = data.advisorId;

  if (data.totalContractValue !== undefined) {
    project.totalContractValue = data.totalContractValue;
    if (!project.advisoryFeePaid) project.advisoryFee = feeFor(data.totalContractValue, project.advisoryFeePercent);
  }

  let feeJustPaid = false;
  if (data.advisoryFeePaid === true && !project.advisoryFeePaid) {
    project.advisoryFeePaid = true;
    project.feePaidAt = new Date();
    if (project.status === "PENDING_FEE") project.status = "IN_PROGRESS";
    feeJustPaid = true;
  } else if (data.advisoryFeePaid === false && project.advisoryFeePaid) {
    project.advisoryFeePaid = false;
    project.feePaidAt = undefined;
    if (project.status === "IN_PROGRESS") project.status = "PENDING_FEE";
  }

  if (data.status && data.status !== project.status) {
    project.status = data.status;
    project.completedAt = data.status === "COMPLETED" ? new Date() : undefined;
  }

  await project.save();
  if (feeJustPaid) await logActivity({ type: "FEE_PAID", project, actor: admin });
  if (data.status === "COMPLETED") await logActivity({ type: "PROJECT_COMPLETED", project, actor: admin });
  if (data.status === "CANCELLED") await logActivity({ type: "PROJECT_CANCELLED", project, actor: admin });

  return json({ project: project.toJSON() });
});

export const DELETE = route(async (_request, { params }) => {
  await requireApiUser("ADMIN");
  const { id } = await params;
  const project = await Project.findById(id);
  if (!project) throw notFound();

  const reports = await Report.find({ projectId: project._id }).select("photos").lean();
  const fileIds = [project.contract?.fileId, ...reports.flatMap((r) => r.photos.map((p) => p.fileId))];

  await Promise.all([
    Report.deleteMany({ projectId: project._id }),
    Milestone.deleteMany({ projectId: project._id }),
    Activity.deleteMany({ projectId: project._id }),
  ]);
  await deleteFiles(fileIds);
  await project.deleteOne();
  return json({ ok: true });
});
