const mongoose = require('mongoose');

/**
 * 访问日志（前台页面访问统计）
 * 由 visitTracker 中间件自动写入，仅记录前台匿名访问。
 * PV = 记录条数；UV = 按 ip 当天去重后的数量。
 */
const visitLogSchema = new mongoose.Schema({
  // 页面类型：home(首页/圈速榜) | car_detail(车型详情)
  page: {
    type: String,
    required: true,
    enum: ['home', 'car_detail'],
  },
  // 访客 IP（用于 UV 去重）
  ip: {
    type: String,
  },
  userAgent: {
    type: String,
  },
}, {
  timestamps: true,
  // 只需要 createdAt
  updatedAt: false,
});

// 按创建时间聚合查询
visitLogSchema.index({ createdAt: -1 });
visitLogSchema.index({ page: 1, createdAt: -1 });

module.exports = mongoose.model('VisitLog', visitLogSchema);
