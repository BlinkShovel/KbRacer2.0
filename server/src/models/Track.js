const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, '赛道名称为必填项'],
    trim: true,
  },
  slug: {
    type: String,
    required: [true, '赛道标识为必填项'],
    unique: true,
    trim: true,
    lowercase: true,
  },
  location: {
    type: String,
    trim: true,
  },
  length: {
    type: Number,
  },
  description: {
    type: String,
  },
  coverImage: {
    type: String,
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  /**
   * 圈速行背景色规则：[{min, max, color, color2}]
   * min/max 为圈速秒数范围
   * color 为主色，color2 为渐变色（可选）
   * 当 color2 存在时，使用 linear-gradient(230deg, color, color2)
   */
  colorRules: {
    type: [{
      min: Number,
      max: Number,
      color: String,
      color2: String,
    }],
    default: [],
  },
}, {
  timestamps: true,
});

// 索引
trackSchema.index({ slug: 1 }, { unique: true });
trackSchema.index({ sortOrder: 1 });

module.exports = mongoose.model('Track', trackSchema);
