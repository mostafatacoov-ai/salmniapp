import mongoose from "mongoose";
import { DEFAULT_FEE_PERCENT } from "../constants.js";

// A single document (key: "platform") holding the platform-wide settings.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "platform" },
    advisoryFeePercent: { type: Number, default: DEFAULT_FEE_PERCENT, min: 0, max: 100 },
    supportEmail: { type: String, trim: true, maxlength: 200, default: "" },
    supportPhone: { type: String, trim: true, maxlength: 60, default: "" },
    paymentInstructions: { type: String, trim: true, maxlength: 3000, default: "" },
    // Empty list = use the built-in phases / checklist in the user's language.
    defaultPhases: { type: [String], default: [] },
    checklistItems: { type: [String], default: [] },
    allowClientSignup: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Setting || mongoose.model("Setting", settingSchema);
