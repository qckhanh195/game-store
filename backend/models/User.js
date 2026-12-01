const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  customId: { type: String, unique: true, sparse: true },
  avatar: { type: String, default: "https://placehold.co/150" },
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin'],
    default: 'user'
  },
  isActive: { type: Boolean, default: true },
  purchasedGames: { type: [Number], default: [] },
  excludedGames: { type: [Number], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);