/**
 * 国籍控制器
 * CRUD 管理国籍及国旗图片
 */

const Country = require('../models/Country');
const OperationLog = require('../models/OperationLog');
const { success, error } = require('../utils/response');
const { parsePagination, paginateResponse } = require('../utils/pagination');

/**
 * GET /api/countries
 * 获取国籍列表（公开）
 */
const getAll = async (req, res, next) => {
  try {
    const { page, pageSize, skip, limit } = parsePagination(req.query);

    const [total, list] = await Promise.all([
      Country.countDocuments({}),
      Country.find({}).sort({ sortOrder: 1, name: 1 }).skip(skip).limit(limit),
    ]);

    return success(res, paginateResponse(list, total, page, pageSize));
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/countries/all
 * 获取全部国籍（不分页，用于下拉选择）
 */
const getAllList = async (req, res, next) => {
  try {
    const list = await Country.find({}).sort({ sortOrder: 1, name: 1 });
    return success(res, list);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/countries
 * 创建国籍（需认证）
 */
const create = async (req, res, next) => {
  try {
    const { name, code, flagUrl, sortOrder } = req.body;
    if (!name) {
      return error(res, 400, '国籍名称为必填项');
    }

    const country = await Country.create({ name, code, flagUrl, sortOrder });

    await OperationLog.create({
      userId: req.user.id,
      action: 'create',
      targetType: 'country',
      targetId: country._id,
      detail: { data: req.body },
      ip: req.ip,
    });

    return success(res, country, '创建成功');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/countries/:id
 * 更新国籍（需认证）
 */
const update = async (req, res, next) => {
  try {
    const country = await Country.findById(req.params.id);
    if (!country) {
      return error(res, 404, '国籍不存在');
    }

    const { name, code, flagUrl, sortOrder } = req.body;
    if (name !== undefined) country.name = name;
    if (code !== undefined) country.code = code;
    if (flagUrl !== undefined) country.flagUrl = flagUrl;
    if (sortOrder !== undefined) country.sortOrder = sortOrder;

    await country.save();

    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'country',
      targetId: country._id,
      detail: { data: req.body },
      ip: req.ip,
    });

    return success(res, country, '更新成功');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/countries/:id
 * 删除国籍（需认证）
 */
const deleteCountry = async (req, res, next) => {
  try {
    const country = await Country.findById(req.params.id);
    if (!country) {
      return error(res, 404, '国籍不存在');
    }

    await country.deleteOne();

    await OperationLog.create({
      userId: req.user.id,
      action: 'delete',
      targetType: 'country',
      targetId: req.params.id,
      detail: { name: country.name },
      ip: req.ip,
    });

    return success(res, null, '删除成功');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAll,
  getAllList,
  create,
  update,
  delete: deleteCountry,
};
