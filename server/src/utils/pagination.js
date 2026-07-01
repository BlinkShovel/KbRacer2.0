/**
 * 分页工具
 * 解析分页参数，返回 skip/limit，生成分页响应格式
 */

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

/**
 * 解析分页参数
 * @param {Object} query - req.query
 * @returns {{ page: number, pageSize: number, skip: number, limit: number }}
 */
const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || DEFAULT_PAGE, 1);
  const pageSize = Math.max(parseInt(query.pageSize, 10) || DEFAULT_PAGE_SIZE, 1);
  const skip = (page - 1) * pageSize;
  const limit = pageSize;
  return { page, pageSize, skip, limit };
};

/**
 * 生成分页响应格式
 * @param {Array} list - 数据列表
 * @param {number} total - 总条数
 * @param {number} page - 当前页
 * @param {number} pageSize - 每页条数
 * @returns {{ list: Array, pagination: Object }}
 */
const paginateResponse = (list, total, page, pageSize) => {
  return {
    list,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
};

module.exports = { parsePagination, paginateResponse };
