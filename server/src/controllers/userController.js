/**
 * 用户管理控制器
 * 用户 CRUD（所有用户权限一致，无角色区分）
 */

const User = require('../models/User');
const OperationLog = require('../models/OperationLog');
const { success, error } = require('../utils/response');
const { parsePagination, paginateResponse } = require('../utils/pagination');

/**
 * GET /api/users
 * 获取用户列表（需认证）
 */
const getAll = async (req, res, next) => {
  try {
    const { page, pageSize, skip, limit } = parsePagination(req.query);

    const [total, list] = await Promise.all([
      User.countDocuments(),
      User.find().select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    return success(res, paginateResponse(list, total, page, pageSize));
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/users
 * 创建用户（需认证）
 */
const create = async (req, res, next) => {
  try {
    const { username, password, nickname, avatar, isActive } = req.body;

    if (!username || !password) {
      return error(res, 400, '用户名和密码为必填项');
    }

    if (password.length < 6) {
      return error(res, 400, '密码长度不能少于6位');
    }

    const user = await User.create({
      username,
      password,
      nickname: nickname || username,
      avatar,
      isActive: isActive ?? true,
    });

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'create',
      targetType: 'user',
      targetId: user._id,
      detail: { username: user.username },
      ip: req.ip,
    });

    // 返回时去除密码
    const userObj = user.toObject();
    delete userObj.password;

    return success(res, userObj, '创建成功');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/users/:id
 * 更新用户（需认证）
 */
const update = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return error(res, 404, '用户不存在');
    }

    const { nickname, avatar, isActive, password } = req.body;
    if (nickname !== undefined) user.nickname = nickname;
    if (avatar !== undefined) user.avatar = avatar;
    if (isActive !== undefined) user.isActive = isActive;
    if (password) {
      if (password.length < 6) {
        return error(res, 400, '密码长度不能少于6位');
      }
      user.password = password;
    }

    await user.save();

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'user',
      targetId: user._id,
      detail: { username: user.username, updatedFields: Object.keys(req.body) },
      ip: req.ip,
    });

    // 返回时去除密码
    const userObj = user.toObject();
    delete userObj.password;

    return success(res, userObj, '更新成功');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/users/:id
 * 删除用户（需认证，不能删除自己）
 */
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return error(res, 400, '不能删除自己的账号');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return error(res, 404, '用户不存在');
    }

    await user.deleteOne();

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'delete',
      targetType: 'user',
      targetId: user._id,
      detail: { username: user.username },
      ip: req.ip,
    });

    return success(res, null, '删除成功');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAll,
  create,
  update,
  delete: deleteUser,
};
