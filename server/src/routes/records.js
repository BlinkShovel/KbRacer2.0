/**
 * 圈速记录路由
 * GET /                - 获取记录列表（公开）
 * GET /:id             - 获取单条记录（公开）
 * POST /               - 创建记录（需认证）
 * PUT /:id             - 更新记录（需认证）
 * DELETE /:id          - 删除记录（需认证）
 * POST /batch          - 批量创建（需认证）
 * PUT /batch           - 批量更新（需认证）
 * DELETE /batch        - 批量删除（需认证）
 * POST /import         - JSON导入（需认证）
 * GET /export/:trackId - 导出为JSON（需认证）
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const auth = require('../middleware/auth');
const recordController = require('../controllers/recordController');

// JSON 文件导入的 multer 配置（接受 .json 文件）
const importStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.resolve('./uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'import-' + uniqueSuffix + path.extname(file.originalname));
  },
});
const importUpload = multer({
  storage: importStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() === '.json' && file.mimetype === 'application/json') {
      cb(null, true);
    } else {
      cb(new Error('只允许上传 JSON 文件'));
    }
  },
});

// 公开路由
router.get('/', recordController.getAll);
// 注意：静态路径 /export 必须在 /:id 前注册，避免被动态参数路由截胡
router.get('/export/:trackId', auth, recordController.exportRecords);
router.get('/:id', recordController.getById);

// 需认证路由 - 批量操作（必须在 /:id 路由之前注册，避免被 /:id 拦截）
router.post('/batch', auth, recordController.batchCreate);
router.put('/batch', auth, recordController.batchUpdate);
router.delete('/batch', auth, recordController.batchDelete);
router.post('/import', auth, importUpload.single('file'), recordController.importRecords);

// 需认证路由 - 单条操作
router.post('/', auth, recordController.create);
router.put('/:id', auth, recordController.update);
router.delete('/:id', auth, recordController.delete);

module.exports = router;
