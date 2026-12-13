import mongoose from "mongoose";
import { REPORT_STATUSES } from "../constants.js";

const { ObjectId } = mongoose.Schema.Types;

const reportSchema = new mongoose.Schema(
  {
    milestoneId: { type: ObjectId, ref: "Milestone", required: true, index: true },
    projectId: { type: ObjectId, ref: "Project", required: true, index: true },
    advisorId: { type: ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: REPORT_STATUSES, required: true },
    notes: { type: String, trim: true, maxlength: 5000, default: "" },
    checklist: [
      {
        _id: false,
        label: { type: String, trim: true, maxlength: 300 },
        passed: { type: Boolean, default: false },
      },
    ],
    photos: [
      {
        _id: false,
        fileId: { type: ObjectId, required: true },
        name: { type: String },
        contentType: { type: String },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.Report || mongoose.model("Report", reportSchema);
