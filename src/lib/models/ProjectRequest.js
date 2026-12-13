import mongoose from "mongoose";
import { REQUEST_STATUSES } from "../constants.js";

const { ObjectId } = mongoose.Schema.Types;

// A client's request for a new project. An admin turns it into a project or declines it with a reason.
const projectRequestSchema = new mongoose.Schema(
  {
    clientId: { type: ObjectId, ref: "User", required: true, index: true },

    location: { type: String, required: true, trim: true, maxlength: 160 },
    address: { type: String, trim: true, maxlength: 400 },
    workshopName: { type: String, trim: true, maxlength: 160 },
    workshopPhone: { type: String, trim: true, maxlength: 40 },
    estimatedValue: { type: Number, min: 0 },
    expectedStart: { type: Date },
    notes: { type: String, trim: true, maxlength: 2000 },

    contract: {
      fileId: { type: ObjectId },
      name: { type: String },
      uploadedAt: { type: Date },
    },

    status: { type: String, enum: REQUEST_STATUSES, default: "PENDING", index: true },
    declineReason: { type: String, trim: true, maxlength: 1000 },
    projectId: { type: ObjectId, ref: "Project" },
    decidedAt: { type: Date },
    decidedBy: { type: ObjectId, ref: "User" },
  },
  { timestamps: true }
);

projectRequestSchema.index({ createdAt: -1 });

export default mongoose.models.ProjectRequest || mongoose.model("ProjectRequest", projectRequestSchema);
