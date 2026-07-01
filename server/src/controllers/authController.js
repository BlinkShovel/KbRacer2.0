/**
 * 认证控制器
 * 登录、获取个人信息、修改密码
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logOperation } = require('../middleware/logger');
const { success, error } = require('../utils/response');
const config = require('../config');

/**
 * 生成 JWT Token
 */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, username: user.username },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

/**
 * POST /api/auth/login
 * 用户登录
 */
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return error(res, 400, '用户名和密码不能为空');
    }

    const user = await User.findOne({ username });
    if (!user) {
      return error(res, 401, '用户名或密码错误');
    }

    if (!user.isActive) {
      return error(res, 401, '账号已被禁用，请联系管理员');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return error(res, 401, '用户名或密码错误');
    }

    // 更新最后登录时间
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user);

    // 记录登录日志
    logOperation({
      userId: user._id,
      action: 'login',
      targetType: 'user',
      targetId: user._id,
      ip: req.ip || req.connection.remoteAddress,
    });

    return success(res, {
      token,
      user: {
        _id: user._id,
        username: user.username,
        nickname: user.nickname,
        avatar: user.avatar,
      },
    }, '登录成功');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/logout
 * 退出登录（JWT 无状态，前端清除即可，此接口仅做记录）
 */
const logout = async (req, res, next) => {
  try {
    return success(res, null, '退出成功');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/profile
 * 获取当前用户信息
 */
const profile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return error(res, 404, '用户不存在');
    }
    return success(res, user);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/auth/password
 * 修改密码
 */
const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return error(res, 400, '旧密码和新密码不能为空');
    }

    if (newPassword.length < 6) {
      return error(res, 400, '新密码长度不能少于6位');
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return error(res, 404, '用户不存在');
    }

    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      return error(res, 400, '旧密码错误');
    }

    user.password = newPassword;
    await user.save();

    return success(res, null, '密码修改成功');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  login,
  logout,
  profile,
  changePassword,
};
