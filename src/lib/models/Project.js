import mongoose from "mongoose";
import { PROJECT_STATUSES } from "../constants.js";

const { ObjectId } = mongoose.Schema.Types;

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 4000 },
    location: { type: String, trim: true, maxlength: 160 },
    address: { type: String, trim: true, maxlength: 400 },

    clientId: { type: ObjectId, ref: "User", required: true, index: true },
    contractorId: { type: ObjectId, ref: "User", index: true },
    advisorId: { type: ObjectId, ref: "User", index: true },

    totalContractValue: { type: Number, required: true, min: 0 },
    advisoryFeePercent: { type: Number, required: true, min: 0, max: 100 },
    advisoryFee: { type: Number, required: true, min: 0 },
    advisoryFeePaid: { type: Boolean, default: false },
    feePaidAt: { type: Date },
    paymentReference: { type: String, trim: true, maxlength: 200 },
    paymentNotifiedAt: { type: Date },

    contract: {
      fileId: { type: ObjectId },
      name: { type: String },
      uploadedAt: { type: Date },
    },

    status: { type: String, enum: PROJECT_STATUSES, default: "PENDING_FEE", index: true },
    startDate: { type: Date },
    expectedEndDate: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.models.Project || mongoose.model("Project", projectSchema);
