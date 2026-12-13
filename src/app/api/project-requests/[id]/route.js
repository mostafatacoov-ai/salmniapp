import { ApiError, json, notFound, requireApiUser, route } from "@/lib/api";
import { deleteFiles } from "@/lib/files";
import { sameId } from "@/lib/serialize";
import ProjectRequest from "@/lib/models/ProjectRequest";

export const GET = route(async (_request, { params }) => {
  const user = await requireApiUser("ADMIN", "CLIENT");
  const { id } = await params;
  const req = await ProjectRequest.findById(id).populate("clientId", "name email phone").lean();
  if (!req) throw notFound();
  if (user.role === "CLIENT" && !sameId(req.clientId, user._id)) throw notFound();
  return json({ request: req });
});

// The client withdraws a request that hasn't been handled yet.
export const DELETE = route(async (_request, { params }) => {
  const client = await requireApiUser("CLIENT");
  const { id } = await params;
  const req = await ProjectRequest.findById(id);
  if (!req || !sameId(req.clientId, client._id)) throw notFound();
  if (req.status !== "PENDING") throw new ApiError(409, "REQUEST_CLOSED", "This request has already been handled");
  const deleted = await ProjectRequest.findOneAndDelete({ _id: req._id, status: "PENDING" });
  if (!deleted) throw new ApiError(409, "REQUEST_CLOSED", "This request has already been handled");
  if (deleted.contract?.fileId) await deleteFiles([deleted.contract.fileId]);
  return json({ ok: true });
});
