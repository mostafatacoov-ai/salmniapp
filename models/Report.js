const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  milestoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Milestone', required: true },
  advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  notes: { type: String, required: true },
  imageUrls: [{ type: String }],
  status: {
    type: String,
    enum: ['APPROVED', 'REJECTED'],
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
