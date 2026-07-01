/**
 * 文件上传路由
 * POST   /image    - 上传单张图片（需认证）
 * POST   /batch    - 批量上传（需认证）
 * GET    /list     - 已上传图片列表（需认证）
 * DELETE /:filename - 删除图片（需认证）
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const uploadController = require('../controllers/uploadController');

router.post('/image', auth, upload.single('file'), uploadController.uploadSingle);
router.post('/batch', auth, upload.array('files', 10), uploadController.uploadBatch);
router.get('/list', auth, uploadController.getList);
router.delete('/:filename', auth, uploadController.deleteFile);

module.exports = router;
