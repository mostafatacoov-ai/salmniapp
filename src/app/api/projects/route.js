import { json, readJson, requireApiUser, route } from "@/lib/api";
import { projectCreateSchema } from "@/lib/validation";
import { listProjects } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { assertPersonRole, feeFor } from "@/lib/people";
import { logActivity } from "@/lib/activity";
import { PROJECT_STATUSES } from "@/lib/constants";
import Project from "@/lib/models/Project";
import Milestone from "@/lib/models/Milestone";

export const GET = route(async (request) => {
  const user = await requireApiUser();
  const status = request.nextUrl.searchParams.get("status");
  return json({ projects: await listProjects(user, { status: PROJECT_STATUSES.includes(status) ? status : undefined }) });
});

export const POST = route(async (request) => {
  const admin = await requireApiUser("ADMIN");
  const data = projectCreateSchema.parse(await readJson(request));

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
  });

  if (phases.length) {
    await Milestone.insertMany(phases.map((title, index) => ({ projectId: project._id, title, orderIndex: index })));
  }

  await logActivity({ type: "PROJECT_CREATED", project, actor: admin });
  return json({ project: project.toJSON() }, { status: 201 });
});
