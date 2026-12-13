import { json, readJson, requireApiUser, route } from "@/lib/api";
import { projectCreateSchema } from "@/lib/validation";
import { listProjects } from "@/lib/data";
import { createProject } from "@/lib/projects";
import { PROJECT_STATUSES } from "@/lib/constants";

export const GET = route(async (request) => {
  const user = await requireApiUser();
  const status = request.nextUrl.searchParams.get("status");
  return json({ projects: await listProjects(user, { status: PROJECT_STATUSES.includes(status) ? status : undefined }) });
});

export const POST = route(async (request) => {
  const admin = await requireApiUser("ADMIN");
  const data = projectCreateSchema.parse(await readJson(request));
  const project = await createProject(data, admin);
  return json({ project: project.toJSON() }, { status: 201 });
});
