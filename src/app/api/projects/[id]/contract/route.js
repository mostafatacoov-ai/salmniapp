import { ApiError, json, notFound, requireApiUser, route } from "@/lib/api";
import { checkFile, deleteFiles, saveFile } from "@/lib/files";
import { logActivity } from "@/lib/activity";
import { CONTRACT_TYPES, MAX_CONTRACT_BYTES } from "@/lib/constants";
import Project from "@/lib/models/Project";

export const POST = route(async (request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const project = await Project.findById(id);
  if (!project) throw notFound();

  let form;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError(400, "VALIDATION", "Expected a file upload");
  }
  const file = form.get("file");
  checkFile(file, { types: CONTRACT_TYPES, maxBytes: MAX_CONTRACT_BYTES });

  const saved = await saveFile(file, { projectId: project._id, kind: "contract" });
  const oldFileId = project.contract?.fileId;
  project.contract = { fileId: saved.fileId, name: saved.name, uploadedAt: new Date() };
  try {
    await project.save();
  } catch (err) {
    await deleteFiles([saved.fileId]);
    throw err;
  }
  if (oldFileId) await deleteFiles([oldFileId]);

  await logActivity({ type: "CONTRACT_UPLOADED", project, actor: admin });
  return json({ contract: project.toJSON().contract });
});

export const DELETE = route(async (_request, { params }) => {
  await requireApiUser("ADMIN");
  const { id } = await params;
  const project = await Project.findById(id);
  if (!project) throw notFound();

  const oldFileId = project.contract?.fileId;
  if (!oldFileId) return json({ ok: true });

  project.contract = undefined;
  await project.save();
  await deleteFiles([oldFileId]);
  return json({ ok: true });
});
