/**
 * 文件上传控制器
 * 单张上传、批量上传、文件列表、删除文件
 */

const fs = require('fs');
const path = require('path');
const { success, error } = require('../utils/response');
const { parsePagination, paginateResponse } = require('../utils/pagination');
const config = require('../config');

/**
 * POST /api/upload/image
 * 上传单张图片（需认证）
 */
const uploadSingle = async (req, res, next) => {
  try {
    if (!req.file) {
      return error(res, 400, '请选择要上传的图片');
    }

    const category = req.body.category || 'car';
    const filename = req.file.filename;
    const url = `/uploads/${filename}`;

    return success(res, {
      filename,
      url,
      size: req.file.size,
      category,
    }, '上传成功');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/upload/batch
 * 批量上传图片（需认证，最多10张）
 */
const uploadBatch = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return error(res, 400, '请选择要上传的图片');
    }

    const category = req.body.category || 'car';
    const files = req.files.map((file) => ({
      filename: file.filename,
      url: `/uploads/${file.filename}`,
      size: file.size,
      category,
    }));

    return success(res, files, `上传成功，共 ${files.length} 张`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/upload/list
 * 获取已上传图片列表（需认证，分页）
 */
const getList = async (req, res, next) => {
  try {
    const { page, pageSize } = parsePagination(req.query);
    const uploadDir = path.resolve(config.uploadDir);

    // 确保目录存在
    if (!fs.existsSync(uploadDir)) {
      return success(res, paginateResponse([], 0, page, pageSize));
    }

    // 读取目录中的文件
    const allFiles = fs.readdirSync(uploadDir);
    // 过滤图片文件
    const imageExts = ['.jpg', '.jpeg', '.png', '.webp'];
    const imageFiles = allFiles.filter((f) => imageExts.includes(path.extname(f).toLowerCase()));

    // 获取文件信息并按修改时间倒序排列
    const fileInfos = imageFiles.map((filename) => {
      const filePath = path.join(uploadDir, filename);
      try {
        const stat = fs.statSync(filePath);
        return {
          filename,
          url: `/uploads/${filename}`,
          size: stat.size,
          updatedAt: stat.mtime,
        };
      } catch (e) {
        return null;
      }
    }).filter(Boolean).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    // 分页
    const total = fileInfos.length;
    const start = (page - 1) * pageSize;
    const list = fileInfos.slice(start, start + pageSize);

    return success(res, paginateResponse(list, total, page, pageSize));
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/upload/:filename
 * 删除图片（需认证）
 */
const deleteFile = async (req, res, next) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(path.resolve(config.uploadDir), filename);

    // 安全检查：防止路径穿越
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return error(res, 400, '无效的文件名');
    }

    if (!fs.existsSync(filePath)) {
      return error(res, 404, '文件不存在');
    }

    fs.unlinkSync(filePath);

    return success(res, null, '删除成功');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadSingle,
  uploadBatch,
  getList,
  deleteFile,
};
