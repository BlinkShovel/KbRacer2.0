/**
 * 种子脚本 - 创建默认 admin 账号
 * 可通过 node src/scripts/seed.js 独立执行
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/kbracer';

const seedAdmin = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB 已连接');

    // 检查是否已存在 admin 账号
    const existingAdmin = await User.findOne({ username: 'admin' });
    if (existingAdmin) {
      console.log('admin 账号已存在，跳过创建');
      process.exit(0);
    }

    // 创建默认 admin 账号
    const admin = await User.create({
      username: 'luchao',
      password: 'kbracer123',
      nickname: '管理员',
      isActive: true,
    });

    console.log(`admin 账号创建成功: ${admin.username}`);
    process.exit(0);
  } catch (err) {
    console.error(`种子数据创建失败: ${err.message}`);
    process.exit(1);
  }
};

seedAdmin();
