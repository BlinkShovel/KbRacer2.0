const mongoose = require('mongoose');

const operationLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, '操作人为必填项'],
  },
  action: {
    type: String,
    required: [true, '操作类型为必填项'],
    enum: ['create', 'update', 'delete', 'import', 'export', 'login'],
  },
  targetType: {
    type: String,
    required: [true, '操作对象类型为必填项'],
    enum: ['track', 'lap_record', 'column_config', 'user', 'country'],
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
  },
  detail: {
    type: Object,
  },
  ip: {
    type: String,
  },
}, {
  timestamps: true,
  // 只需要 createdAt，不需要 updatedAt
  updatedAt: false,
});

// 索引
operationLogSchema.index({ userId: 1, createdAt: -1 });
operationLogSchema.index({ targetType: 1, targetId: 1 });

module.exports = mongoose.model('OperationLog', operationLogSchema);
