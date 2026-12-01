const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, trim: true, lowercase: true },
  type: {
    type: String,
    enum: ['category', 'tag'],
    default: 'category'
  },
  description: { type: String, default: '' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

categorySchema.index({ slug: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema);
