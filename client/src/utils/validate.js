/**
 * 必填校验规则
 * @param {string} message 提示信息
 * @returns {object} 校验规则对象
 */
export function requiredRule(message) {
  return {
    required: true,
    message: message || '此项为必填项',
    trigger: 'blur'
  }
}

/**
 * 最小长度校验规则
 * @param {number} min 最小长度
 * @param {string} message 提示信息
 * @returns {object} 校验规则对象
 */
export function minLengthRule(min, message) {
  return {
    min,
    message: message || `长度不能少于${min}个字符`,
    trigger: 'blur'
  }
}
