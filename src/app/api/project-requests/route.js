import mongoose from "mongoose";
import { ApiError, json, requireApiUser, route } from "@/lib/api";
import { projectRequestSchema } from "@/lib/validation";
import { listProjectRequests } from "@/lib/data";
import { checkFile, deleteFiles, saveFile } from "@/lib/files";
import { logActivity } from "@/lib/activity";
import { rateLimit } from "@/lib/rate-limit";
import { CONTRACT_TYPES, MAX_CONTRACT_BYTES, MAX_PENDING_REQUESTS, REQUEST_STATUSES } from "@/lib/constants";
import ProjectRequest from "@/lib/models/ProjectRequest";

// Admins list every request; clients list their own.
export const GET = route(async (request) => {
  const user = await requireApiUser("ADMIN", "CLIENT");
  const status = request.nextUrl.searchParams.get("status");
  return json({ requests: await listProjectRequests(user, { status: REQUEST_STATUSES.includes(status) ? status : undefined }) });
});

// A client asks for a new project (multipart form; the contract PDF is optional).
export const POST = route(async (request) => {
  const client = await requireApiUser("CLIENT");
  if (!rateLimit(`project-request:${client._id}`, { limit: 10, windowMs: 60 * 60 * 1000 })) {
    throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Try again later.");
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError(400, "VALIDATION", "Expected form data");
  }
  const text = (key) => {
    const v = form.get(key);
    return typeof v === "string" ? v : undefined;
  };
  const data = projectRequestSchema.parse({
    location: text("location") ?? "",
    address: text("address"),
    workshopName: text("workshopName"),
    workshopPhone: text("workshopPhone"),
    estimatedValue: text("estimatedValue"),
    expectedStart: text("expectedStart"),
    notes: text("notes"),
  });

  const pending = await ProjectRequest.countDocuments({ clientId: client._id, status: "PENDING" });
  if (pending >= MAX_PENDING_REQUESTS) {
    throw new ApiError(400, "TOO_MANY_REQUESTS", "You already have several requests under review");
  }

  const file = form.get("contract");
  const hasFile = file && typeof file !== "string" && file.size > 0;
  if (hasFile) checkFile(file, { types: CONTRACT_TYPES, maxBytes: MAX_CONTRACT_BYTES });

  const _id = new mongoose.Types.ObjectId();
  let saved = null;
  try {
    if (hasFile) saved = await saveFile(file, { requestId: _id, kind: "request-contract" });
    const doc = await ProjectRequest.create({
      _id,
      clientId: client._id,
      ...data,
      ...(saved ? { contract: { fileId: saved.fileId, name: saved.name, uploadedAt: new Date() } } : {}),
    });
    await logActivity({ type: "PROJECT_REQUESTED", actor: client, detail: data.location });
    return json({ request: doc.toJSON() }, { status: 201 });
  } catch (err) {
    if (saved) await deleteFiles([saved.fileId]);
    throw err;
  }
});
