/**
 * 表头配置路由
 * GET  /track/:trackId       - 获取某赛道的表头配置（公开）
 * PUT  /track/:trackId       - 更新表头配置（需认证）
 * POST /track/:trackId/reset - 重置为默认表头（需认证）
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const columnController = require('../controllers/columnController');

// 公开路由
router.get('/track/:trackId', columnController.getByTrackId);

// 需认证路由
router.put('/track/:trackId', auth, columnController.update);
router.post('/track/:trackId/reset', auth, columnController.reset);

module.exports = router;
