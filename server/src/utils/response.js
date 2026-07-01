/**
 * 统一响应格式工具
 * 成功: { code: 200, message: "xxx", data: {...} }
 * 失败: { code: 4xx/5xx, message: "xxx", data: null }
 */

const success = (res, data = null, message = 'success') => {
  return res.json({
    code: 200,
    message,
    data,
  });
};

const error = (res, code = 500, message = '服务器内部错误') => {
  return res.status(code).json({
    code,
    message,
    data: null,
  });
};

module.exports = { success, error };
