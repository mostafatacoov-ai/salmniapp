// Adds demo data so you can try every portal: 1 client, 1 contractor, 1 advisor and 3 projects.
//
//   npm run seed:demo -- --yes                      add the demo data (password: Demo12345)
//   npm run seed:demo -- --yes --password "x..."    choose the demo accounts' password
//   npm run seed:demo -- --remove                   delete ONLY the demo accounts and their projects
//
// Demo accounts use the @demo.salimni.app email domain, so real accounts are never touched.
// No admin is created: create yours at /ar/setup first. Remove the demo data before going live.
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connect, disconnect, parseArgs } from "./_shared.mjs";
import User from "../src/lib/models/User.js";
import Project from "../src/lib/models/Project.js";
import Milestone from "../src/lib/models/Milestone.js";
import Report from "../src/lib/models/Report.js";
import Activity from "../src/lib/models/Activity.js";
import Setting from "../src/lib/models/Setting.js";
import { DEFAULT_CHECKLIST, DEFAULT_FEE_PERCENT, DEFAULT_PHASES } from "../src/lib/constants.js";

const DOMAIN = "@demo.salimni.app";
const args = parseArgs();

if (!args.yes && !args.remove) {
  console.log("This adds demo users and projects to your database.");
  console.log("Run again with --yes to continue, or --remove to delete existing demo data.");
  process.exit(1);
}

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (n) => new Date(Date.now() + n * DAY);
// Today at the given Cairo hour (Egypt is UTC+2 / UTC+3 in summer; +2 keeps it in working hours).
const todayAtCairo = (hour) => {
  const d = new Date();
  d.setUTCHours(hour - 2, 0, 0, 0);
  return d;
};

async function removeDemo() {
  const users = await User.find({ email: { $regex: `${DOMAIN.replace(/\./g, "\\.")}$` } }).select("_id");
  const ids = users.map((u) => u._id);
  const projects = await Project.find({ $or: [{ clientId: { $in: ids } }, { contractorId: { $in: ids } }] }).select("_id contract");
  const pids = projects.map((p) => p._id);
  const reports = await Report.find({ projectId: { $in: pids } }).select("photos").lean();
  const fileIds = [
    ...projects.map((p) => p.contract?.fileId),
    ...reports.flatMap((r) => (r.photos || []).map((p) => p.fileId)),
  ].filter(Boolean);

  if (fileIds.length) {
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "files" });
    for (const fid of fileIds) {
      await bucket.delete(new mongoose.Types.ObjectId(String(fid))).catch(() => {});
    }
  }

  await Promise.all([
    Report.deleteMany({ projectId: { $in: pids } }),
    Milestone.deleteMany({ projectId: { $in: pids } }),
    Milestone.updateMany({ advisorId: { $in: ids } }, { $unset: { advisorId: 1, scheduledFor: 1 } }),
    Project.updateMany({ advisorId: { $in: ids } }, { $unset: { advisorId: 1 } }),
    Activity.deleteMany({ $or: [{ projectId: { $in: pids } }, { actorId: { $in: ids } }] }),
  ]);
  await Project.deleteMany({ _id: { $in: pids } });
  await User.deleteMany({ _id: { $in: ids } });
  return { users: ids.length, projects: pids.length };
}

async function seed() {
  if (await User.exists({ email: { $regex: `${DOMAIN.replace(/\./g, "\\.")}$` } })) {
    console.log("Demo data already exists. Run with --remove first to recreate it.");
    return;
  }
  const password = typeof args.password === "string" ? args.password : "Demo12345";
  if (password.length < 8) throw new Error("--password must be at least 8 characters");
  const passwordHash = await bcrypt.hash(password, 10);

  const settings = await Setting.findOne({ key: "platform" }).lean();
  const feePercent = settings?.advisoryFeePercent ?? DEFAULT_FEE_PERCENT;

  const [client, contractor, advisor] = await User.create([
    { name: "أحمد سامي", email: `client${DOMAIN}`, role: "CLIENT", phone: "01000000001", passwordHash },
    { name: "محمود حسن", email: `contractor${DOMAIN}`, role: "CONTRACTOR", phone: "01000000002", company: "ورشة النخبة للمطابخ", passwordHash },
    { name: "م. سارة علي", email: `advisor${DOMAIN}`, role: "ADVISOR", phone: "01000000003", passwordHash },
  ]);

  const phases = DEFAULT_PHASES.ar;
  const checklist = DEFAULT_CHECKLIST.ar;
  const passAll = checklist.map((label) => ({ label, passed: true }));

  const makeProject = (p) => {
    const fee = Math.round(((p.totalContractValue * feePercent) / 100) * 100) / 100;
    return Project.create({
      clientId: client._id,
      contractorId: contractor._id,
      advisorId: advisor._id,
      advisoryFeePercent: feePercent,
      advisoryFee: fee,
      ...p,
    });
  };

  // 1) Active project: two phases approved, the third waiting for today's inspection.
  const p1 = await makeProject({
    title: "مطبخ مودرن خشب أرو — التجمع الخامس",
    description: "مطبخ على شكل L بجزيرة وسطية، خشب أرو طبيعي مع رخام كوارتز أبيض.",
    location: "القاهرة الجديدة",
    address: "التجمع الخامس، الحي الأول، فيلا 12",
    totalContractValue: 185000,
    advisoryFeePaid: true,
    feePaidAt: daysFromNow(-30),
    paymentReference: "INSTAPAY-48213",
    status: "IN_PROGRESS",
    startDate: daysFromNow(-30),
    expectedEndDate: daysFromNow(35),
  });
  const m1 = await Milestone.insertMany(
    phases.map((title, i) => ({
      projectId: p1._id,
      title,
      orderIndex: i,
      dueDate: daysFromNow(-25 + i * 10),
      status: i < 2 ? "APPROVED" : i === 2 ? "READY_FOR_INSPECTION" : "PENDING",
      approvedAt: i < 2 ? daysFromNow(-24 + i * 9) : undefined,
      inspectionCount: i < 2 ? 1 : 0,
      advisorId: i <= 2 ? advisor._id : undefined,
      requestedAt: i === 2 ? daysFromNow(-1) : i < 2 ? daysFromNow(-25 + i * 9) : undefined,
      scheduledFor: i === 2 ? todayAtCairo(11) : undefined,
      contractorNote: i === 2 ? "الهياكل جاهزة في الورشة، الزيارة متاحة من 10 صباحًا." : undefined,
    }))
  );
  for (const i of [0, 1]) {
    await Report.create({
      milestoneId: m1[i]._id,
      projectId: p1._id,
      advisorId: advisor._id,
      status: "APPROVED",
      notes: i === 0 ? "تم اعتماد التصميم وعينات الخشب والرخام مطابقة للعقد." : "التقطيع دقيق والمقاسات مطابقة للرسومات.",
      checklist: passAll,
      createdAt: m1[i].approvedAt,
    });
  }

  // 2) Active project: second phase rejected, waiting for the contractor's fix.
  const p2 = await makeProject({
    title: "مطبخ كلاسيك — الشيخ زايد",
    description: "مطبخ كلاسيك بلون أوف وايت مع إكسسوارات نحاسية.",
    location: "الشيخ زايد",
    address: "الحي 16، عمارة 4، الدور الثالث",
    totalContractValue: 142000,
    advisoryFeePaid: true,
    feePaidAt: daysFromNow(-20),
    paymentReference: "CIB-TRX-99017",
    status: "IN_PROGRESS",
    startDate: daysFromNow(-20),
    expectedEndDate: daysFromNow(40),
  });
  const m2 = await Milestone.insertMany(
    phases.map((title, i) => ({
      projectId: p2._id,
      title,
      orderIndex: i,
      dueDate: daysFromNow(-15 + i * 10),
      status: i === 0 ? "APPROVED" : i === 1 ? "FIX_REQUIRED" : "PENDING",
      approvedAt: i === 0 ? daysFromNow(-14) : undefined,
      inspectionCount: i < 2 ? 1 : 0,
      advisorId: i < 2 ? advisor._id : undefined,
      requestedAt: i < 2 ? daysFromNow(-15 + i * 11) : undefined,
    }))
  );
  await Report.create({
    milestoneId: m2[0]._id,
    projectId: p2._id,
    advisorId: advisor._id,
    status: "APPROVED",
    notes: "التصميم معتمد من العميل والخامات مطابقة.",
    checklist: passAll,
    createdAt: daysFromNow(-14),
  });
  await Report.create({
    milestoneId: m2[1]._id,
    projectId: p2._id,
    advisorId: advisor._id,
    status: "REJECTED",
    notes: "١- ألواح الوحدة العلوية بها تقشير في الحواف.\n٢- سُمك الخشب 16 مم بدلًا من 18 مم المتفق عليه في وحدات الحوض.\nيرجى الاستبدال ثم طلب إعادة المعاينة.",
    checklist: checklist.map((label, i) => ({ label, passed: i !== 1 && i !== 2 })),
    createdAt: daysFromNow(-3),
  });

  // 3) New project: the client reported paying the fee; the admin has to confirm it.
  const p3 = await makeProject({
    title: "مطبخ بولي لاك — مدينة نصر",
    description: "مطبخ بولي لاك لامع رمادي مع أجهزة بيلت إن.",
    location: "مدينة نصر",
    address: "شارع عباس العقاد، عمارة 25",
    totalContractValue: 98000,
    status: "PENDING_FEE",
    paymentReference: "VODAFONE-CASH-55102",
    paymentNotifiedAt: daysFromNow(-1),
    expectedEndDate: daysFromNow(60),
  });
  await Milestone.insertMany(phases.map((title, i) => ({ projectId: p3._id, title, orderIndex: i })));

  const meta = (p, m, actor) => ({ project: p.title, milestone: m?.title, actor: actor?.name });
  await Activity.create([
    { type: "PROJECT_CREATED", projectId: p1._id, meta: meta(p1), createdAt: daysFromNow(-31) },
    { type: "FEE_PAID", projectId: p1._id, meta: meta(p1), createdAt: daysFromNow(-30) },
    { type: "PROJECT_CREATED", projectId: p2._id, meta: meta(p2), createdAt: daysFromNow(-21) },
    { type: "FEE_PAID", projectId: p2._id, meta: meta(p2), createdAt: daysFromNow(-20) },
    { type: "INSPECTION_APPROVED", projectId: p1._id, milestoneId: m1[1]._id, actorId: advisor._id, meta: meta(p1, m1[1], advisor), createdAt: m1[1].approvedAt },
    { type: "PROJECT_CREATED", projectId: p3._id, meta: meta(p3), createdAt: daysFromNow(-5) },
    { type: "INSPECTION_REJECTED", projectId: p2._id, milestoneId: m2[1]._id, actorId: advisor._id, meta: meta(p2, m2[1], advisor), createdAt: daysFromNow(-3) },
    { type: "PAYMENT_NOTICE", projectId: p3._id, actorId: client._id, meta: meta(p3, null, client), createdAt: daysFromNow(-1) },
    { type: "INSPECTION_REQUESTED", projectId: p1._id, milestoneId: m1[2]._id, actorId: contractor._id, meta: meta(p1, m1[2], contractor), createdAt: daysFromNow(-1) },
    { type: "INSPECTION_SCHEDULED", projectId: p1._id, milestoneId: m1[2]._id, meta: meta(p1, m1[2]), createdAt: daysFromNow(-0.5) },
  ]);

  console.log("Demo data added. Sign in with any of these (password: " + (args.password ? "the one you chose" : password) + "):");
  for (const u of [client, contractor, advisor]) console.log(`  ${u.role.padEnd(10)} ${u.email}`);
  console.log("Remove it before going live:  npm run seed:demo -- --remove");
}

try {
  const dbName = await connect();
  console.log(`Database: "${dbName}"`);
  if (args.remove) {
    const r = await removeDemo();
    console.log(`Removed ${r.users} demo user(s) and ${r.projects} demo project(s).`);
  } else {
    await seed();
  }
} catch (err) {
  console.error("Failed:", err.message);
  process.exitCode = 1;
} finally {
  await disconnect();
}
