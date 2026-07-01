/**
 * 认证路由
 * POST /login, POST /logout, GET /profile, PUT /password
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authController = require('../controllers/authController');

router.post('/login', authController.login);
router.post('/logout', auth, authController.logout);
router.get('/profile', auth, authController.profile);
router.put('/password', auth, authController.changePassword);

module.exports = router;
