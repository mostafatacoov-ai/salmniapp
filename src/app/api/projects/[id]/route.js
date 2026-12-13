import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { projectUpdateSchema } from "@/lib/validation";
import { getProjectDetail } from "@/lib/data";
import { assertPersonRole, feeFor } from "@/lib/people";
import { logActivity } from "@/lib/activity";
import { deleteFiles } from "@/lib/files";
import { sameId } from "@/lib/serialize";
import Project from "@/lib/models/Project";
import Milestone from "@/lib/models/Milestone";
import Report from "@/lib/models/Report";
import Activity from "@/lib/models/Activity";
import ProjectRequest from "@/lib/models/ProjectRequest";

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

  // Only validate role/active status when reassigning a person, so projects with a later-disabled user remain editable.
  if (data.clientId && !sameId(data.clientId, project.clientId)) await assertPersonRole(data.clientId, "CLIENT");
  if (data.contractorId && !sameId(data.contractorId, project.contractorId)) await assertPersonRole(data.contractorId, "CONTRACTOR");
  if (data.advisorId && !sameId(data.advisorId, project.advisorId)) await assertPersonRole(data.advisorId, "ADVISOR");

  const nextStart = data.startDate !== undefined ? data.startDate : project.startDate;
  const nextEnd = data.expectedEndDate !== undefined ? data.expectedEndDate : project.expectedEndDate;
  if (nextStart && nextEnd && nextEnd < nextStart) {
    throw new ApiError(400, "VALIDATION", "Expected end date cannot be before start date");
  }

  for (const key of ["title", "description", "location", "address", "clientId", "startDate", "expectedEndDate"]) {
    if (data[key] !== undefined) project[key] = data[key];
  }
  if (data.contractorId !== undefined) project.contractorId = data.contractorId;
  if (data.advisorId !== undefined) project.advisorId = data.advisorId;

  if (data.clearPaymentNotice && !project.advisoryFeePaid) {
    project.paymentNotifiedAt = undefined;
    project.paymentReference = undefined;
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
    project.paymentNotifiedAt = undefined;
    project.paymentReference = undefined;
    if (project.status === "IN_PROGRESS") project.status = "PENDING_FEE";
  }

  if (data.totalContractValue !== undefined) {
    project.totalContractValue = data.totalContractValue;
    if (!project.advisoryFeePaid) project.advisoryFee = feeFor(data.totalContractValue, project.advisoryFeePercent);
  }

  let statusChangedTo = null;
  if (data.status && data.status !== project.status) {
    if (data.status === "IN_PROGRESS" && !project.advisoryFeePaid && project.advisoryFee > 0) {
      throw new ApiError(400, "FEE_UNPAID", "Confirm advisory fee payment before activating the project");
    }
    if (data.status === "PENDING_FEE" && project.advisoryFeePaid) {
      throw new ApiError(400, "INVALID_STATE", "Mark the fee as unpaid before returning to awaiting fee");
    }
    project.status = data.status;
    project.completedAt = data.status === "COMPLETED" ? new Date() : undefined;
    statusChangedTo = data.status;
  }

  await project.save();
  if (feeJustPaid) await logActivity({ type: "FEE_PAID", project, actor: admin });
  if (statusChangedTo === "COMPLETED") await logActivity({ type: "PROJECT_COMPLETED", project, actor: admin });
  if (statusChangedTo === "CANCELLED") await logActivity({ type: "PROJECT_CANCELLED", project, actor: admin });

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
    // A request this project came from stays approved, without a link to a deleted project.
    ProjectRequest.updateMany({ projectId: project._id }, { $unset: { projectId: 1 } }),
  ]);
  await deleteFiles(fileIds);
  await project.deleteOne();
  return json({ ok: true });
});
