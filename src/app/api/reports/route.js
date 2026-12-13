import { ApiError, isObjectId, json, notFound, requireApiUser, route } from "@/lib/api";
import { reportFieldsSchema } from "@/lib/validation";
import { listReports } from "@/lib/data";
import { checkFile, deleteFiles, saveFile } from "@/lib/files";
import { logActivity } from "@/lib/activity";
import { IMAGE_TYPES, MAX_PHOTO_BYTES, MAX_PHOTOS_PER_REPORT } from "@/lib/constants";
import Milestone from "@/lib/models/Milestone";
import Project from "@/lib/models/Project";
import Report from "@/lib/models/Report";

export const GET = route(async (request) => {
  const user = await requireApiUser();
  const projectId = request.nextUrl.searchParams.get("projectId");
  return json({ reports: await listReports(user, { projectId: isObjectId(projectId) ? projectId : undefined }) });
});

// Advisor submits the inspection result for a phase (multipart form with photos).
export const POST = route(async (request) => {
  const advisor = await requireApiUser("ADVISOR", "ADMIN");

  let form;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError(400, "VALIDATION", "Expected form data");
  }

  let checklist = [];
  try {
    checklist = JSON.parse(form.get("checklist") || "[]");
  } catch {
    throw new ApiError(400, "VALIDATION", "Invalid checklist");
  }
  const data = reportFieldsSchema.parse({
    milestoneId: form.get("milestoneId"),
    status: form.get("status"),
    notes: form.get("notes") || "",
    checklist,
  });
  if (data.status === "REJECTED" && data.notes.length < 3) {
    throw new ApiError(400, "NOTES_REQUIRED", "Describe what must be fixed");
  }

  const photos = form.getAll("photos").filter((f) => typeof f !== "string" && f.size > 0);
  if (photos.length > MAX_PHOTOS_PER_REPORT) throw new ApiError(400, "TOO_MANY_FILES", "Too many photos");
  photos.forEach((p) => checkFile(p, { types: IMAGE_TYPES, maxBytes: MAX_PHOTO_BYTES }));

  const milestone = await Milestone.findById(data.milestoneId);
  if (!milestone) throw notFound();
  if (milestone.status !== "READY_FOR_INSPECTION") {
    throw new ApiError(400, "INVALID_STATE", "This phase is not waiting for an inspection");
  }
  const project = await Project.findById(milestone.projectId);
  if (!project) throw notFound();

  const saved = [];
  try {
    for (const photo of photos) saved.push(await saveFile(photo, { projectId: project._id, kind: "inspection" }));
  } catch (err) {
    await deleteFiles(saved.map((s) => s.fileId));
    throw err;
  }

  const report = await Report.create({
    milestoneId: milestone._id,
    projectId: project._id,
    advisorId: advisor._id,
    status: data.status,
    notes: data.notes,
    checklist: data.checklist,
    photos: saved,
  });

  milestone.status = data.status === "APPROVED" ? "APPROVED" : "FIX_REQUIRED";
  milestone.approvedAt = data.status === "APPROVED" ? new Date() : undefined;
  milestone.inspectionCount = (milestone.inspectionCount || 0) + 1;
  milestone.advisorId = milestone.advisorId || advisor._id;
  await milestone.save();

  await logActivity({
    type: data.status === "APPROVED" ? "INSPECTION_APPROVED" : "INSPECTION_REJECTED",
    project,
    milestone,
    actor: advisor,
  });

  // When every phase is approved the project is complete.
  if (data.status === "APPROVED" && project.status === "IN_PROGRESS") {
    const remaining = await Milestone.countDocuments({ projectId: project._id, status: { $ne: "APPROVED" } });
    if (remaining === 0) {
      project.status = "COMPLETED";
      project.completedAt = new Date();
      await project.save();
      await logActivity({ type: "PROJECT_COMPLETED", project, actor: advisor });
    }
  }

  return json({ report: report.toJSON() }, { status: 201 });
});
