const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

// 加载环境变量配置（优先于其他模块）
require('dotenv').config();

const config = require('./src/config');
const connectDB = require('./src/config/database');
const routes = require('./src/routes');
const errorHandler = require('./src/middleware/errorHandler');
const visitTracker = require('./src/middleware/visitTracker');

const app = express();

// 信任反向代理（nginx），使 req.ip 取到真实客户端 IP（用于 UV 去重）
app.set('trust proxy', 1);

// 连接 MongoDB
connectDB();

// 基础中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// 静态文件服务 - 上传文件
const uploadDir = config.uploadDir;
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(path.resolve(uploadDir)));

// 注册路由
app.use('/api', visitTracker);
app.use('/api', routes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ code: 200, message: 'kbRacer API is running' });
});

// 404 处理
app.use((req, res) => {
  res.status(404).json({ code: 404, message: '接口不存在', data: null });
});

// 全局错误处理中间件
app.use(errorHandler);

const PORT = config.port;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
