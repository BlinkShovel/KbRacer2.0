/**
 * 操作日志记录中间件
 * 记录到 OperationLog 集合
 */

const OperationLog = require('../models/OperationLog');

/**
 * 记录操作日志
 * @param {Object} params - { userId, action, targetType, targetId, detail, ip }
 */
const logOperation = async ({ userId, action, targetType, targetId = null, detail = null, ip = null }) => {
  try {
    await OperationLog.create({
      userId,
      action,
      targetType,
      targetId,
      detail,
      ip,
    });
  } catch (err) {
    console.error(`[操作日志记录失败] ${err.message}`);
  }
};

/**
 * 操作日志中间件工厂函数
 * 在路由中使用: router.post('/', auth, logMiddleware('create', 'lap_record'), controller)
 */
const logMiddleware = (action, targetType) => {
  return (req, res, next) => {
    // 在响应完成后记录日志
    const originalEnd = res.end;
    res.end = function (...args) {
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
        logOperation({
          userId: req.user.id,
          action,
          targetType,
          targetId: req.params.id || null,
          detail: { body: req.body, params: req.params },
          ip: req.ip || req.connection.remoteAddress,
        });
      }
      originalEnd.apply(res, args);
    };
    next();
  };
};

module.exports = { logOperation, logMiddleware };
