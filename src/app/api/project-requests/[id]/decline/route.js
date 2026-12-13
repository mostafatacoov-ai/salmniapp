import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { declineRequestSchema } from "@/lib/validation";
import ProjectRequest from "@/lib/models/ProjectRequest";

// The admin declines a request; the reason is shown to the client.
export const POST = route(async (request, { params }) => {
  const admin = await requireApiUser("ADMIN");
  const { id } = await params;
  const { reason } = declineRequestSchema.parse(await readJson(request));
  const updated = await ProjectRequest.findOneAndUpdate(
    { _id: id, status: "PENDING" },
    { $set: { status: "DECLINED", declineReason: reason, decidedAt: new Date(), decidedBy: admin._id } },
    { returnDocument: "after" }
  );
  if (!updated) {
    if (await ProjectRequest.exists({ _id: id })) throw new ApiError(409, "REQUEST_CLOSED", "This request has already been handled");
    throw notFound();
  }
  return json({ request: updated.toJSON() });
});
