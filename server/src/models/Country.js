const mongoose = require('mongoose');

const countrySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, '国籍名称为必填项'],
    trim: true,
  },
  code: {
    type: String,
    trim: true,
    uppercase: true,
  },
  flagUrl: {
    type: String,
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

countrySchema.index({ sortOrder: 1, name: 1 });

module.exports = mongoose.model('Country', countrySchema);
