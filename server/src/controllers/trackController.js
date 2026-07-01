/**
 * 赛道控制器
 * 赛道 CRUD + slug 查询 + 排序更新
 */

const Track = require('../models/Track');
const OperationLog = require('../models/OperationLog');
const { success, error } = require('../utils/response');
const { parsePagination, paginateResponse } = require('../utils/pagination');

/**
 * GET /api/tracks
 * 获取赛道列表（公开，支持分页/搜索/筛选）
 */
const getAll = async (req, res, next) => {
  try {
    const { page, pageSize, skip, limit } = parsePagination(req.query);
    const { keyword, isActive } = req.query;

    // 构建查询条件
    const query = {};
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { location: { $regex: keyword, $options: 'i' } },
      ];
    }
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const [total, list] = await Promise.all([
      Track.countDocuments(query),
      Track.find(query).sort({ sortOrder: 1, createdAt: -1 }).skip(skip).limit(limit),
    ]);

    return success(res, paginateResponse(list, total, page, pageSize));
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tracks/:id
 * 获取赛道详情
 */
const getById = async (req, res, next) => {
  try {
    const track = await Track.findById(req.params.id);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }
    return success(res, track);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/tracks/slug/:slug
 * 按 slug 获取赛道
 */
const getBySlug = async (req, res, next) => {
  try {
    const track = await Track.findOne({ slug: req.params.slug });
    if (!track) {
      return error(res, 404, '赛道不存在');
    }
    return success(res, track);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/tracks
 * 创建赛道（需认证）
 */
const create = async (req, res, next) => {
  try {
    const { name, slug, location, length, description, coverImage, sortOrder, isActive, colorRules } = req.body;

    if (!name || !slug) {
      return error(res, 400, '赛道名称和标识为必填项');
    }

    const track = await Track.create({
      name,
      slug,
      location,
      length,
      description,
      coverImage,
      sortOrder: sortOrder ?? 0,
      isActive: isActive ?? true,
      colorRules: colorRules || [],
    });

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'create',
      targetType: 'track',
      targetId: track._id,
      detail: { data: req.body },
      ip: req.ip,
    });

    return success(res, track, '创建成功');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/tracks/:id
 * 更新赛道（需认证）
 */
const update = async (req, res, next) => {
  try {
    const track = await Track.findById(req.params.id);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    const allowedFields = ['name', 'slug', 'location', 'length', 'description', 'coverImage', 'sortOrder', 'isActive', 'colorRules'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        track[field] = req.body[field];
      }
    });

    await track.save();

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'track',
      targetId: track._id,
      detail: { data: req.body },
      ip: req.ip,
    });

    return success(res, track, '更新成功');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/tracks/:id
 * 删除赛道（需认证）
 */
const deleteTrack = async (req, res, next) => {
  try {
    const track = await Track.findById(req.params.id);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    await track.deleteOne();

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'delete',
      targetType: 'track',
      targetId: track._id,
      detail: { name: track.name },
      ip: req.ip,
    });

    return success(res, null, '删除成功');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/tracks/:id/sort
 * 更新排序（需认证）
 */
const updateSort = async (req, res, next) => {
  try {
    const { sortOrder } = req.body;
    if (sortOrder === undefined) {
      return error(res, 400, '排序值为必填项');
    }

    const track = await Track.findById(req.params.id);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    track.sortOrder = sortOrder;
    await track.save();

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'track',
      targetId: track._id,
      detail: { sortOrder },
      ip: req.ip,
    });

    return success(res, track, '排序更新成功');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAll,
  getById,
  getBySlug,
  create,
  update,
  delete: deleteTrack,
  updateSort,
};
