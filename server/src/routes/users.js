/**
 * 用户管理路由
 * GET    /     - 用户列表（需认证）
 * POST   /     - 创建用户（需认证）
 * PUT    /:id  - 更新用户（需认证）
 * DELETE /:id  - 删除用户（需认证）
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const userController = require('../controllers/userController');

router.get('/', auth, userController.getAll);
router.post('/', auth, userController.create);
router.put('/:id', auth, userController.update);
router.delete('/:id', auth, userController.delete);

module.exports = router;
