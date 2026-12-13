import "server-only";
import { getSettings } from "./settings";
import { assertPersonRole, feeFor } from "./people";
import { logActivity } from "./activity";
import Project from "./models/Project";
import Milestone from "./models/Milestone";

// Creates a project with its stages from validated `projectCreateSchema` data.
// Used by the admin's "New project" form and when approving a client's project request.
export async function createProject(data, admin, { contract } = {}) {
  await assertPersonRole(data.clientId, "CLIENT");
  await assertPersonRole(data.contractorId, "CONTRACTOR");
  await assertPersonRole(data.advisorId, "ADVISOR");

  const settings = await getSettings();
  const percent = settings.advisoryFeePercent;
  const { phases = [], ...fields } = data;
  const advisoryFee = feeFor(fields.totalContractValue, percent);
  const zeroFee = advisoryFee === 0;

  const project = await Project.create({
    ...fields,
    advisoryFeePercent: percent,
    advisoryFee,
    advisoryFeePaid: zeroFee,
    feePaidAt: zeroFee ? new Date() : undefined,
    status: zeroFee ? "IN_PROGRESS" : "PENDING_FEE",
    ...(contract?.fileId ? { contract } : {}),
  });

  if (phases.length) {
    await Milestone.insertMany(phases.map((title, index) => ({ projectId: project._id, title, orderIndex: index })));
  }

  await logActivity({ type: "PROJECT_CREATED", project, actor: admin });
  return project;
}
