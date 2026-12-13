import "server-only";
import { cache } from "react";
import { connectDB } from "./db";
import { canReadProject, projectScope } from "./access";
import { toPlain } from "./serialize";
import User from "./models/User";
import Project from "./models/Project";
import Milestone from "./models/Milestone";
import Report from "./models/Report";
import Activity from "./models/Activity";
import ProjectRequest from "./models/ProjectRequest";
import { NEW_CLIENT_DAYS } from "./constants";

const PERSON = "name email phone company role";

// ---------- projects ----------

async function attachProgress(projects) {
  if (!projects.length) return projects;
  const milestones = await Milestone.find({ projectId: { $in: projects.map((p) => p._id) } })
    .sort({ orderIndex: 1 })
    .select("projectId title status orderIndex dueDate scheduledFor")
    .lean();
  const byProject = new Map();
  for (const m of milestones) {
    const key = String(m.projectId);
    if (!byProject.has(key)) byProject.set(key, []);
    byProject.get(key).push(m);
  }
  for (const p of projects) {
    const ms = byProject.get(String(p._id)) || [];
    const current = ms.find((m) => m.status !== "APPROVED") || null;
    p.progress = {
      total: ms.length,
      approved: ms.filter((m) => m.status === "APPROVED").length,
      ready: ms.filter((m) => m.status === "READY_FOR_INSPECTION").length,
      fix: ms.filter((m) => m.status === "FIX_REQUIRED").length,
      current: current ? { _id: current._id, title: current.title, status: current.status } : null,
    };
  }
  return projects;
}

export async function listProjects(user, { status } = {}) {
  await connectDB();
  const filter = { ...projectScope(user) };
  if (status) filter.status = status;
  const projects = await Project.find(filter)
    .populate("clientId", PERSON)
    .populate("contractorId", PERSON)
    .populate("advisorId", PERSON)
    .sort({ createdAt: -1 })
    .lean();
  await attachProgress(projects);
  return toPlain(projects);
}

export const getProjectDetail = cache(async (user, id) => {
  await connectDB();
  const project = await Project.findById(id)
    .populate("clientId", PERSON)
    .populate("contractorId", PERSON)
    .populate("advisorId", PERSON)
    .lean()
    .catch(() => null);
  if (!project || !canReadProject(user, project)) return null;

  const [milestones, reports] = await Promise.all([
    Milestone.find({ projectId: project._id }).populate("advisorId", PERSON).sort({ orderIndex: 1 }).lean(),
    Report.find({ projectId: project._id }).populate("advisorId", "name").sort({ createdAt: -1 }).lean(),
  ]);
  await attachProgress([project]);
  return toPlain({ project, milestones, reports });
});

// ---------- milestones ----------

async function scopedProjectIds(user) {
  const scope = projectScope(user);
  if (!Object.keys(scope).length) return null; // all projects
  const projects = await Project.find(scope).select("_id").lean();
  return projects.map((p) => p._id);
}

export async function listMilestones(user, { statuses, advisorId, onlyActiveProjects = false } = {}) {
  await connectDB();
  const filter = {};
  if (statuses?.length) filter.status = { $in: statuses };
  if (advisorId !== undefined) filter.advisorId = advisorId;
  const ids = await scopedProjectIds(user);
  if (ids) filter.projectId = { $in: ids };

  let milestones = await Milestone.find(filter)
    .populate({
      path: "projectId",
      select: "title location address status clientId contractorId advisorId",
      populate: [
        { path: "clientId", select: PERSON },
        { path: "contractorId", select: PERSON },
      ],
    })
    .populate("advisorId", PERSON)
    .sort({ scheduledFor: 1, requestedAt: 1, updatedAt: -1 })
    .lean();

  milestones = milestones.filter((m) => m.projectId);
  if (onlyActiveProjects) milestones = milestones.filter((m) => m.projectId.status === "IN_PROGRESS");
  return toPlain(milestones);
}

export const getMilestoneForInspection = cache(async (user, id) => {
  await connectDB();
  const milestone = await Milestone.findById(id)
    .populate({
      path: "projectId",
      populate: [
        { path: "clientId", select: PERSON },
        { path: "contractorId", select: PERSON },
      ],
    })
    .populate("advisorId", PERSON)
    .lean()
    .catch(() => null);
  if (!milestone?.projectId || !canReadProject(user, milestone.projectId)) return null;
  const reports = await Report.find({ milestoneId: milestone._id }).populate("advisorId", "name").sort({ createdAt: -1 }).lean();
  return toPlain({ milestone, reports });
});

// ---------- reports ----------

export async function listReports(user, { projectId, milestoneId, advisorId, limit = 200 } = {}) {
  await connectDB();
  const filter = {};
  if (projectId) filter.projectId = projectId;
  if (milestoneId) filter.milestoneId = milestoneId;
  if (advisorId) filter.advisorId = advisorId;
  const ids = await scopedProjectIds(user);
  if (ids) filter.projectId = projectId ? (ids.some((i) => String(i) === String(projectId)) ? projectId : null) : { $in: ids };

  const reports = await Report.find(filter)
    .populate("milestoneId", "title orderIndex status")
    .populate("projectId", "title")
    .populate("advisorId", "name")
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return toPlain(reports);
}

// ---------- activity ----------

export async function listActivity(user, limit = 12) {
  await connectDB();
  const ids = await scopedProjectIds(user);
  // Sign-ups and project requests have no project: only admins see those.
  const filter = ids ? { projectId: { $in: ids } } : user.role === "ADMIN" ? {} : { projectId: { $ne: null } };
  const items = await Activity.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
  return toPlain(items);
}

// ---------- project requests ----------

// Admins see every request; clients see their own. Other roles have none.
// `recentDays`: only requests still under review or decided within that many days.
export async function listProjectRequests(user, { status, recentDays } = {}) {
  await connectDB();
  if (user.role !== "ADMIN" && user.role !== "CLIENT") return [];
  const filter = user.role === "CLIENT" ? { clientId: user._id } : {};
  if (status) filter.status = status;
  if (recentDays) {
    filter.$or = [{ status: "PENDING" }, { decidedAt: { $gte: new Date(Date.now() - recentDays * 24 * 60 * 60 * 1000) } }];
  }
  const requests = await ProjectRequest.find(filter)
    .populate("clientId", PERSON)
    .populate("decidedBy", "name")
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  return toPlain(requests);
}

// ---------- users ----------

export async function listUsers({ role } = {}) {
  await connectDB();
  const filter = role ? { role } : {};
  const users = await User.find(filter).sort({ createdAt: -1 }).lean();
  return toPlain(users).map(({ __v, ...u }) => u);
}

export async function listPeopleByRole() {
  const users = await listUsers();
  const pick = (role) =>
    users.filter((u) => u.role === role && u.isActive).map(({ _id, name, email, company, phone }) => ({ _id, name, email, company, phone }));
  return { clients: pick("CLIENT"), contractors: pick("CONTRACTOR"), advisors: pick("ADVISOR") };
}

// ---------- dashboard numbers ----------

export async function adminStats() {
  await connectDB();
  const activeProjects = await Project.find({ status: "IN_PROGRESS" }).select("_id").lean();
  const activeIds = activeProjects.map((p) => p._id);

  const [projectsByStatus, usersByRole, fees, ready, unassigned, fix, notices] = await Promise.all([
    Project.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    Project.aggregate([
      { $match: { status: { $ne: "CANCELLED" } } },
      { $group: { _id: "$advisoryFeePaid", total: { $sum: "$advisoryFee" } } },
    ]),
    activeIds.length ? Milestone.countDocuments({ projectId: { $in: activeIds }, status: "READY_FOR_INSPECTION" }) : 0,
    activeIds.length ? Milestone.countDocuments({ projectId: { $in: activeIds }, status: "READY_FOR_INSPECTION", advisorId: null }) : 0,
    activeIds.length ? Milestone.countDocuments({ projectId: { $in: activeIds }, status: "FIX_REQUIRED" }) : 0,
    Project.countDocuments({ advisoryFeePaid: false, paymentNotifiedAt: { $ne: null }, status: { $ne: "CANCELLED" } }),
  ]);
  const [pendingRequests, newClients] = await Promise.all([ProjectRequest.countDocuments({ status: "PENDING" }), newClientsWithoutProject()]);
  const byKey = (arr, field = "count") => Object.fromEntries(arr.map((r) => [String(r._id), r[field]]));
  const feeMap = byKey(fees, "total");
  return {
    projects: byKey(projectsByStatus),
    users: byKey(usersByRole),
    feesCollected: feeMap.true || 0,
    feesOutstanding: feeMap.false || 0,
    readyForInspection: ready,
    unassignedInspections: unassigned,
    fixRequired: fix,
    paymentNotices: notices,
    pendingRequests,
    newClients,
  };
}

// Clients who signed up recently and still have no project and no request waiting: someone should follow up.
async function newClientsWithoutProject() {
  const since = new Date(Date.now() - NEW_CLIENT_DAYS * 24 * 60 * 60 * 1000);
  const recent = await User.find({ role: "CLIENT", isActive: true, createdAt: { $gte: since } }).select("_id").lean();
  if (!recent.length) return 0;
  const ids = recent.map((u) => u._id);
  const [withProject, withRequest] = await Promise.all([
    Project.distinct("clientId", { clientId: { $in: ids } }),
    ProjectRequest.distinct("clientId", { clientId: { $in: ids }, status: "PENDING" }),
  ]);
  const covered = new Set([...withProject, ...withRequest].map(String));
  return ids.filter((id) => !covered.has(String(id))).length;
}

export async function advisorStats(user) {
  await connectDB();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [week, rejectedWeek, total] = await Promise.all([
    Report.countDocuments({ advisorId: user._id, createdAt: { $gte: weekAgo } }),
    Report.countDocuments({ advisorId: user._id, status: "REJECTED", createdAt: { $gte: weekAgo } }),
    Report.countDocuments({ advisorId: user._id }),
  ]);
  return { week, rejectedWeek, total };
}
