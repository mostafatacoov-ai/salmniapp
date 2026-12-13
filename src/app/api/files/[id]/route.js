import { notFound, requireApiUser, route } from "@/lib/api";
import { canReadProject } from "@/lib/access";
import { fileStream, findFile } from "@/lib/files";
import Project from "@/lib/models/Project";

const INLINE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

// Serves a stored contract or photo to users who can see the project it belongs to.
export const GET = route(async (request, { params }) => {
  const user = await requireApiUser();
  const { id } = await params;
  const file = await findFile(id);
  if (!file) throw notFound();

  const project = await Project.findById(file.metadata?.projectId).select("clientId contractorId").lean();
  if (!project || !canReadProject(user, project)) throw notFound();

  const type = file.metadata?.contentType || "application/octet-stream";
  const download = request.nextUrl.searchParams.get("download") === "1" || !INLINE_TYPES.has(type);
  const encoded = encodeURIComponent(file.filename);

  const headers = {
    "Content-Type": type,
    "Content-Length": String(file.length),
    "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encoded}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!download && type === "application/pdf") {
    headers["Content-Security-Policy"] = "sandbox";
  }

  return new Response(fileStream(file._id), { headers });
});
