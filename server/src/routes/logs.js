/**
 * 操作日志路由
 * GET / - 查询操作日志列表（需认证）
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const logController = require('../controllers/logController');

router.get('/', auth, logController.getLogs);

module.exports = router;
