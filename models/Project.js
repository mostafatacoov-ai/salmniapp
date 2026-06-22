const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  contractorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, required: true },
  description: { type: String },
  totalContractValue: { type: Number, required: true },
  advisoryFee: { type: Number, required: true },
  advisoryFeePaid: { type: Boolean, default: false },
  contractPdfUrl: { type: String },
  status: {
    type: String,
    enum: ['PENDING_FEE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    default: 'PENDING_FEE'
  }
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);
