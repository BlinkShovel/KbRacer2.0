/**
 * 加密工具 - bcryptjs 封装
 */

const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

/**
 * 哈希密码
 * @param {string} password - 明文密码
 * @returns {Promise<string>} 哈希后的密码
 */
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return bcrypt.hash(password, salt);
};

/**
 * 比较密码
 * @param {string} candidatePassword - 待验证的明文密码
 * @param {string} hashedPassword - 数据库中存储的哈希密码
 * @returns {Promise<boolean>} 是否匹配
 */
const comparePassword = async (candidatePassword, hashedPassword) => {
  return bcrypt.compare(candidatePassword, hashedPassword);
};

module.exports = { hashPassword, comparePassword };
