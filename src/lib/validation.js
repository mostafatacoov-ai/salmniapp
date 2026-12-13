import { z } from "zod";
import { MILESTONE_STATUSES, PROJECT_STATUSES, ROLES } from "./constants";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
// Optional fields: a missing key stays `undefined` ("leave unchanged" in PATCH requests),
// while an explicit empty value ("" or null) means "clear this field".
const optionalId = z
  .union([objectId, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v === undefined ? undefined : v || null));
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v || ""));
const optionalDate = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (v === undefined) return undefined;
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Invalid date" });
      return z.NEVER;
    }
    return d;
  });

export const password = z.string().min(8, "Password must be at least 8 characters").max(200);
export const email = z.string().trim().toLowerCase().pipe(z.email("Invalid email address"));
const name = z.string().trim().min(2, "Name is too short").max(120);
const phone = optionalText(40);

export const loginSchema = z.object({ email, password: z.string().min(1).max(200) });

export const registerSchema = z.object({ name, email, password, phone });

export const setupSchema = z.object({ name, email, password });

export const profileSchema = z.object({
  name: name.optional(),
  phone,
  company: optionalText(120),
  currentPassword: z.string().max(200).optional(),
  newPassword: password.optional().or(z.literal("")),
});

export const userCreateSchema = z.object({
  name,
  email,
  password,
  role: z.enum(ROLES),
  phone,
  company: optionalText(120),
});

export const userUpdateSchema = z.object({
  name: name.optional(),
  email: email.optional(),
  role: z.enum(ROLES).optional(),
  phone,
  company: optionalText(120),
  isActive: z.boolean().optional(),
  password: password.optional().or(z.literal("")),
});

const strictNumber = (schema) =>
  z.preprocess((v) => {
    if (v === "" || v === null || v === undefined) return v;
    if (typeof v === "string") {
      const n = Number(v.trim());
      return Number.isNaN(n) ? v : n;
    }
    return v;
  }, schema);

const money = strictNumber(z.number().min(0, "Must be zero or more").max(1e12));

function validateDateRange(data, ctx) {
  if (data.startDate && data.expectedEndDate && data.expectedEndDate < data.startDate) {
    ctx.addIssue({
      code: "custom",
      path: ["expectedEndDate"],
      message: "Expected end date cannot be before start date",
    });
  }
}

export const projectCreateSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    description: optionalText(4000),
    location: optionalText(160),
    address: optionalText(400),
    clientId: objectId,
    contractorId: optionalId,
    advisorId: optionalId,
    totalContractValue: money,
    startDate: optionalDate,
    expectedEndDate: optionalDate,
    phases: z.array(z.string().trim().min(1).max(160)).max(30).optional(),
  })
  .superRefine(validateDateRange);

export const projectUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    description: optionalText(4000),
    location: optionalText(160),
    address: optionalText(400),
    clientId: objectId.optional(),
    contractorId: optionalId,
    advisorId: optionalId,
    totalContractValue: money.optional(),
    status: z.enum(PROJECT_STATUSES).optional(),
    advisoryFeePaid: z.boolean().optional(),
    clearPaymentNotice: z.boolean().optional(),
    startDate: optionalDate,
    expectedEndDate: optionalDate,
  })
  .superRefine(validateDateRange);

// A client's request for a new project (sent as form fields, so empty strings mean "not given").
const optionalMoney = z.preprocess((v) => (v === "" || v === null ? undefined : v), money.optional());
export const projectRequestSchema = z.object({
  location: z.string().trim().min(2, "Please enter the area or city").max(160),
  address: optionalText(400),
  workshopName: optionalText(160),
  workshopPhone: optionalText(40),
  estimatedValue: optionalMoney,
  expectedStart: optionalDate,
  notes: optionalText(2000),
});

export const declineRequestSchema = z.object({
  reason: z.string().trim().min(3, "Please give a reason").max(1000),
});

export const paymentNoticeSchema = z.object({
  reference: z.string().trim().min(2, "Please enter the transfer reference").max(200),
});

export const milestoneCreateSchema = z.object({
  projectId: objectId,
  title: z.string().trim().min(2).max(160),
  description: optionalText(2000),
  dueDate: optionalDate,
});

export const milestoneUpdateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: optionalText(2000),
  dueDate: optionalDate,
  status: z.enum(MILESTONE_STATUSES).optional(),
  advisorId: optionalId,
  scheduledFor: optionalDate,
  move: z.enum(["up", "down"]).optional(),
});

export const requestInspectionSchema = z.object({
  note: optionalText(1000),
});

export const settingsSchema = z.object({
  advisoryFeePercent: strictNumber(z.number().min(0).max(100)).optional(),
  supportEmail: z.union([email, z.literal("")]).optional(),
  supportPhone: optionalText(60),
  paymentInstructions: optionalText(3000),
  defaultPhases: z.array(z.string().trim().min(1).max(160)).max(30).optional(),
  checklistItems: z.array(z.string().trim().min(1).max(300)).max(40).optional(),
  allowClientSignup: z.boolean().optional(),
});

export const reportFieldsSchema = z.object({
  milestoneId: objectId,
  status: z.enum(["APPROVED", "REJECTED"]),
  notes: z.string().trim().max(5000).default(""),
  checklist: z
    .array(z.object({ label: z.string().trim().min(1).max(300), passed: z.boolean() }))
    .max(40)
    .default([]),
});
