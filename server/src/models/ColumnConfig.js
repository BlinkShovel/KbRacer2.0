const mongoose = require('mongoose');

const columnConfigSchema = new mongoose.Schema({
  trackId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Track',
    required: [true, '赛道ID为必填项'],
    unique: true,
  },
  fields: {
    type: Array,
    default: [],
  },
  filters: {
    type: Array,
    default: [],
  },
}, {
  timestamps: true,
});

// 索引
columnConfigSchema.index({ trackId: 1 }, { unique: true });

module.exports = mongoose.model('ColumnConfig', columnConfigSchema);
