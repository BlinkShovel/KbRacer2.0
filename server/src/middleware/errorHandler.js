/**
 * 全局错误处理中间件
 * 区分 ValidationError, CastError, 11000重复键等，返回统一格式
 */

const { error } = require('../utils/response');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error(`[错误] ${err.message}`);

  // Mongoose 验证错误
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return error(res, 400, messages.join('; '));
  }

  // Mongoose CastError（无效的 ObjectId 等）
  if (err.name === 'CastError') {
    return error(res, 400, `无效的 ${err.path}: ${err.value}`);
  }

  // MongoDB 重复键错误
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue).join(', ');
    return error(res, 400, `${field} 已存在`);
  }

  // JWT 错误
  if (err.name === 'JsonWebTokenError') {
    return error(res, 401, '无效的认证令牌');
  }

  if (err.name === 'TokenExpiredError') {
    return error(res, 401, '认证令牌已过期');
  }

  // Multer 文件上传错误
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return error(res, 400, '文件大小超出限制');
    }
    return error(res, 400, `文件上传错误: ${err.message}`);
  }

  // 默认服务器错误
  return error(res, 500, process.env.NODE_ENV === 'production' ? '服务器内部错误' : err.message);
};

module.exports = errorHandler;
