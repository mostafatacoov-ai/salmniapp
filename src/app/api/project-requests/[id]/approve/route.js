import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { projectCreateSchema } from "@/lib/validation";
import { createProject } from "@/lib/projects";
import { moveFileToProject } from "@/lib/files";
import ProjectRequest from "@/lib/models/ProjectRequest";

// The admin turns a client's request into a project. The client is always the one who sent the request,
// and the contract PDF they attached moves to the new project.
export const POST = route(async (request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const req = await ProjectRequest.findById(id);
  if (!req) throw notFound();
  if (req.status !== "PENDING") throw new ApiError(409, "REQUEST_CLOSED", "This request has already been handled");

  const body = await readJson(request);
  const data = projectCreateSchema.parse({ ...body, clientId: String(req.clientId) });

  // Claim the request first so two admins cannot create two projects from it.
  const claimed = await ProjectRequest.findOneAndUpdate(
    { _id: req._id, status: "PENDING" },
    { $set: { status: "APPROVED", decidedAt: new Date(), decidedBy: admin._id } },
    { returnDocument: "after" }
  );
  if (!claimed) throw new ApiError(409, "REQUEST_CLOSED", "This request has already been handled");

  const contract = req.contract?.fileId ? { fileId: req.contract.fileId, name: req.contract.name, uploadedAt: new Date() } : undefined;
  let project;
  try {
    project = await createProject(data, admin, { contract });
  } catch (err) {
    await ProjectRequest.updateOne({ _id: req._id }, { $set: { status: "PENDING" }, $unset: { decidedAt: 1, decidedBy: 1 } });
    throw err;
  }
  if (contract) await moveFileToProject(contract.fileId, project._id);
  claimed.projectId = project._id;
  await claimed.save();

  return json({ project: project.toJSON(), request: claimed.toJSON() }, { status: 201 });
});
