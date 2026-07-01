/**
 * 路由汇总注册
 */

const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const trackRoutes = require('./tracks');
const recordRoutes = require('./records');
const columnRoutes = require('./columns');
const uploadRoutes = require('./upload');
const statsRoutes = require('./stats');
const userRoutes = require('./users');
const logRoutes = require('./logs');
const countryRoutes = require('./countries');

router.use('/auth', authRoutes);
router.use('/tracks', trackRoutes);
router.use('/records', recordRoutes);
router.use('/columns', columnRoutes);
router.use('/upload', uploadRoutes);
router.use('/stats', statsRoutes);
router.use('/users', userRoutes);
router.use('/logs', logRoutes);
router.use('/countries', countryRoutes);

module.exports = router;
