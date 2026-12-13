import mongoose from "mongoose";
import { MILESTONE_STATUSES } from "../constants.js";

const { ObjectId } = mongoose.Schema.Types;

const milestoneSchema = new mongoose.Schema(
  {
    projectId: { type: ObjectId, ref: "Project", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000 },
    orderIndex: { type: Number, required: true },
    status: { type: String, enum: MILESTONE_STATUSES, default: "PENDING", index: true },
    dueDate: { type: Date },

    // Set by the contractor when asking for an inspection.
    requestedAt: { type: Date },
    contractorNote: { type: String, trim: true, maxlength: 1000 },

    // Set by the admin when dispatching an advisor.
    advisorId: { type: ObjectId, ref: "User", index: true },
    scheduledFor: { type: Date },

    approvedAt: { type: Date },
    inspectionCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.Milestone || mongoose.model("Milestone", milestoneSchema);
