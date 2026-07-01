/**
 * 赛道路由
 * GET /           - 获取赛道列表（公开）
 * GET /:id        - 获取赛道详情（公开）
 * GET /slug/:slug - 按 slug 获取赛道（公开）
 * POST /          - 创建赛道（需认证）
 * PUT /:id        - 更新赛道（需认证）
 * DELETE /:id     - 删除赛道（需认证）
 * PUT /:id/sort   - 更新排序（需认证）
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const trackController = require('../controllers/trackController');

// 公开路由
router.get('/', trackController.getAll);
router.get('/slug/:slug', trackController.getBySlug);
router.get('/:id', trackController.getById);

// 需认证路由
router.post('/', auth, trackController.create);
router.put('/:id', auth, trackController.update);
router.delete('/:id', auth, trackController.delete);
router.put('/:id/sort', auth, trackController.updateSort);

module.exports = router;
