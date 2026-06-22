const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: { 
    type: String, 
    enum: ['CLIENT', 'CONTRACTOR', 'ADVISOR', 'ADMIN'], 
    default: 'CLIENT' 
  },
  avatarUrl: { type: String },
  // Additional fields for specific roles can be added here
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
