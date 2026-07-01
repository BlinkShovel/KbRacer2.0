/**
 * JWT 验证中间件
 * 从 Authorization header 提取 Bearer token，验证后将 user 信息挂到 req.user
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const { error } = require('../utils/response');

const auth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return error(res, 401, '未提供认证令牌，请先登录');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(res, 401, '认证令牌已过期，请重新登录');
    }
    return error(res, 401, '无效的认证令牌');
  }
};

module.exports = auth;
