const mongoose = require('mongoose');
const config = require('./index');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(config.mongodbUri);
    console.log(`MongoDB 已连接: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB 连接失败: ${error.message}`);
    process.exit(1);
  }
};

// 连接事件监听
mongoose.connection.on('connected', () => {
  console.log('Mongoose 已连接到 MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error(`Mongoose 连接错误: ${err.message}`);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose 已断开 MongoDB 连接');
});

// 优雅断连
const gracefulExit = async () => {
  try {
    await mongoose.connection.close();
    console.log('Mongoose 连接已通过应用终止正常关闭');
    process.exit(0);
  } catch (err) {
    console.error(`Mongoose 关闭连接时出错: ${err.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', gracefulExit);
process.on('SIGTERM', gracefulExit);

module.exports = connectDB;
