/**
 * 国籍路由
 * GET    /        - 获取国籍列表（公开，分页）
 * GET    /all     - 获取全部国籍（公开，不分页）
 * POST   /        - 创建国籍（需认证）
 * PUT    /:id     - 更新国籍（需认证）
 * DELETE /:id     - 删除国籍（需认证）
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const countryController = require('../controllers/countryController');

// 公开路由
router.get('/', countryController.getAll);
router.get('/all', countryController.getAllList);

// 需认证路由
router.post('/', auth, countryController.create);
router.put('/:id', auth, countryController.update);
router.delete('/:id', auth, countryController.delete);

module.exports = router;
