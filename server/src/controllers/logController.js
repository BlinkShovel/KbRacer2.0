/**
 * 操作日志控制器
 * GET /api/logs - 查询操作日志列表（需认证）
 */

const OperationLog = require('../models/OperationLog');
const { success } = require('../utils/response');
const { parsePagination, paginateResponse } = require('../utils/pagination');

/**
 * GET /api/logs
 * 分页查询操作日志，支持按用户/操作类型/对象类型/时间范围筛选
 */
const getLogs = async (req, res, next) => {
  try {
    const { page, pageSize, skip, limit } = parsePagination(req.query);
    const { userId, action, targetType, startDate, endDate } = req.query;

    const query = {};
    if (userId) query.userId = userId;
    if (action) query.action = action;
    if (targetType) query.targetType = targetType;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const [total, list] = await Promise.all([
      OperationLog.countDocuments(query),
      OperationLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'username nickname'),
    ]);

    return success(res, paginateResponse(list, total, page, pageSize));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getLogs,
};
