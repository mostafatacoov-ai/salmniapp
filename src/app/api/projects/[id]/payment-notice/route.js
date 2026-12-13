import { ApiError, json, notFound, readJson, requireApiUser, route } from "@/lib/api";
import { paymentNoticeSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";
import { sameId } from "@/lib/serialize";
import { rateLimit } from "@/lib/rate-limit";
import Project from "@/lib/models/Project";

// The client tells Salimni they have transferred the advisory fee.
// An admin then checks the payment and marks the fee as paid.
export const POST = route(async (request, { params }) => {
  const user = await requireApiUser("CLIENT");
  const { id } = await params;
  const project = await Project.findById(id);
  if (!project || !sameId(project.clientId, user._id)) throw notFound();
  if (project.advisoryFeePaid) throw new ApiError(400, "ALREADY_PAID", "This fee is already paid");
  if (project.status === "CANCELLED" || project.status === "COMPLETED") {
    throw new ApiError(400, "INVALID_STATE", "This project is not awaiting payment");
  }
  if (!rateLimit(`payment-notice:${user._id}:${project._id}`, { limit: 10, windowMs: 60 * 60 * 1000 })) {
    throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Try again later.");
  }

  const { reference } = paymentNoticeSchema.parse(await readJson(request));
  project.paymentReference = reference;
  project.paymentNotifiedAt = new Date();
  await project.save();

  await logActivity({ type: "PAYMENT_NOTICE", project, actor: user });
  return json({ project: project.toJSON() });
});
