import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

// Timeline of important events, shown in the dashboards.
// The message is rendered in the reader's language from `type` + `meta`.
const activitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    projectId: { type: ObjectId, ref: "Project", index: true },
    milestoneId: { type: ObjectId, ref: "Milestone" },
    actorId: { type: ObjectId, ref: "User" },
    meta: {
      project: { type: String },
      milestone: { type: String },
      actor: { type: String },
      detail: { type: String },
    },
  },
  { timestamps: true }
);

activitySchema.index({ createdAt: -1 });

export default mongoose.models.Activity || mongoose.model("Activity", activitySchema);
