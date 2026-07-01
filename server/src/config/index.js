require('dotenv').config();

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/kbracer',
  jwtSecret: process.env.JWT_SECRET || 'default-dev-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  uploadMaxSize: parseInt(process.env.UPLOAD_MAX_SIZE, 10) || 5242880, // 5MB
};

module.exports = config;
