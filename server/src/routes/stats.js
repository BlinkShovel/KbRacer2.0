/**
 * 数据统计路由
 * GET /overview      - 总览数据（需认证）
 * GET /ranking/:id   - 某赛道排名（公开）
 * GET /compare       - 多车型对比（公开）
 * GET /distribution  - 分布统计（需认证）
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const statsController = require('../controllers/statsController');

// 需认证路由
router.get('/overview', auth, statsController.getOverview);
router.get('/distribution', auth, statsController.getDistribution);
router.get('/visits', auth, statsController.getVisitTrend);

// 公开路由
router.get('/ranking/:trackId', statsController.getRanking);
router.get('/compare', statsController.getCompare);

module.exports = router;
