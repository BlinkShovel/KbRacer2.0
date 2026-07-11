/**
 * 前台访问统计中间件
 * 仅记录前台页面访问（PV），UV 由聚合查询按 IP 去重。
 *
 * 识别策略：
 * - 只统计 GET 请求
 * - 跳过带 Authorization 的请求（后台管理请求均携带 token，天然排除）
 * - 页面归类（选取每个页面加载时“代表性”的一个 API，避免重复计数）：
 *   - GET /api/records/:id      → 车型详情页(car_detail)
 *   - GET /api/records(?trackId)→ 首页/圈速榜(home)
 * - 其它 API（tracks/columns 等）不单独计数
 */

const VisitLog = require('../models/VisitLog');

// 24位 ObjectId
const CAR_DETAIL_RE = /^\/api\/records\/[a-f0-9]{24}\/?$/i;
// records 列表（首页加载必调）
const HOME_RE = /^\/api\/records\/?$/i;

function resolvePage(pathname) {
  if (CAR_DETAIL_RE.test(pathname)) return 'car_detail';
  if (HOME_RE.test(pathname)) return 'home';
  return null;
}

const visitTracker = (req, res, next) => {
  // 仅统计前台匿名 GET 请求
  if (req.method !== 'GET') return next();
  if (req.headers.authorization) return next();

  // 用 originalUrl 去掉 query 后精确匹配（不受中间件挂载前缀影响）
  const pathname = (req.originalUrl || req.url || '').split('?')[0];
  const page = resolvePage(pathname);
  if (!page) return next();

  // 异步写入，不阻塞响应
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || req.ip
    || req.connection?.remoteAddress
    || '';
  VisitLog.create({
    page,
    ip,
    userAgent: req.headers['user-agent'] || '',
  }).catch((err) => {
    console.error(`[访问统计记录失败] ${err.message}`);
  });

  next();
};

module.exports = visitTracker;
