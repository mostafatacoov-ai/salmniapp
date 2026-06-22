const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  title: { type: String, required: true },
  description: { type: String },
  orderIndex: { type: Number, required: true },
  status: {
    type: String,
    enum: ['PENDING', 'READY_FOR_INSPECTION', 'FIX_REQUIRED', 'APPROVED'],
    default: 'PENDING'
  }
}, { timestamps: true });

module.exports = mongoose.model('Milestone', milestoneSchema);
