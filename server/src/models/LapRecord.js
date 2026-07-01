const mongoose = require('mongoose');

const lapRecordSchema = new mongoose.Schema({
  trackId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Track',
    required: [true, '赛道ID为必填项'],
  },
  rank: {
    type: Number,
  },
  carName: {
    type: String,
    required: [true, '车型名称为必填项'],
    trim: true,
  },
  price: {
    type: Number,
  },
  horsepower: {
    type: Number,
  },
  horsepowerText: {
    type: String,
  },
  lapTime: {
    type: String,
  },
  lapTimeSeconds: {
    type: Number,
    required: [true, '圈速(秒)为必填项'],
  },
  tire: {
    type: String,
  },
  temperature: {
    type: Number,
  },
  powertrain: {
    type: String,
  },
  topSpeed: {
    type: Number,
  },
  acceleration0100: {
    type: Number,
  },
  modLevel: {
    type: Number,
  },
  link: {
    type: String,
  },
  linkTitle: {
    type: String,
  },
  driver: {
    type: String,
  },
  carImage: {
    type: String,
  },
  carCategory: {
    type: String,
  },
  carSubCategory: {
    type: String,
  },
  isMod: {
    type: String,
  },
  fuelType: {
    type: String,
  },
  origin: {
    type: String,
  },
  countryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Country',
  },
  isPublished: {
    type: Boolean,
    default: true,
  },
  note: {
    type: String,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

// 索引
lapRecordSchema.index({ trackId: 1, lapTimeSeconds: 1 });
lapRecordSchema.index({ trackId: 1, carName: 1 });
lapRecordSchema.index({ carName: 1 });

// pre-save hook: 自动从 lapTimeSeconds 换算 lapTime
lapRecordSchema.pre('save', function (next) {
  if (this.lapTimeSeconds != null) {
    const totalSeconds = this.lapTimeSeconds;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = (totalSeconds % 60).toFixed(2);
    // 补零：确保秒部分至少有5位（如 5.00 → 05.00）
    const secondsStr = seconds.length < 5 ? '0' + seconds : seconds;
    this.lapTime = `${minutes}:${secondsStr}`;
  }
  next();
});

module.exports = mongoose.model('LapRecord', lapRecordSchema);
