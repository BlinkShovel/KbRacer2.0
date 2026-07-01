/**
 * 表头配置控制器
 * 获取/更新/重置赛道表头配置
 */

const ColumnConfig = require('../models/ColumnConfig');
const Track = require('../models/Track');
const OperationLog = require('../models/OperationLog');
const { success, error } = require('../utils/response');

/**
 * 默认表头字段配置（重置时使用）
 * 列顺序按照 1.0 原型：排名→车型→圈速→马力→售价→轮胎→气温→动力总成→尾速→0-100→改装程度→链接
 */
const defaultFields = [
  { key: 'rank', label: '排名', type: 'auto_rank', width: 80, sortable: true, filterable: false, required: false, isVisible: true, sortOrder: 1, options: [], unit: '' },
  { key: 'carName', label: '车型', type: 'text', width: 200, sortable: false, filterable: true, required: true, isVisible: true, sortOrder: 2, options: [], unit: '' },
  { key: 'lapTimeSeconds', label: '圈速', type: 'lapTime', width: 120, sortable: true, filterable: false, required: false, isVisible: true, sortOrder: 3, options: [], unit: '' },
  { key: 'horsepower', label: '马力', type: 'number', width: 100, sortable: true, filterable: false, required: false, isVisible: true, sortOrder: 4, options: [], unit: 'Ps' },
  { key: 'price', label: '售价(万)', type: 'number', width: 100, sortable: true, filterable: false, required: false, isVisible: true, sortOrder: 5, options: [], unit: '万' },
  { key: 'tire', label: '轮胎', type: 'text', width: 180, sortable: false, filterable: false, required: false, isVisible: true, sortOrder: 6, options: [], unit: '' },
  { key: 'temperature', label: '气温', type: 'number', width: 80, sortable: true, filterable: false, required: false, isVisible: true, sortOrder: 7, options: [], unit: '℃' },
  { key: 'powertrain', label: '动力总成', type: 'text', width: 160, sortable: false, filterable: false, required: false, isVisible: true, sortOrder: 8, options: [], unit: '' },
  { key: 'topSpeed', label: '尾速', type: 'number', width: 100, sortable: true, filterable: false, required: false, isVisible: true, sortOrder: 9, options: [], unit: 'km/h' },
  { key: 'acceleration0100', label: '0-100', type: 'number', width: 100, sortable: true, filterable: false, required: false, isVisible: true, sortOrder: 10, options: [], unit: '秒' },
  { key: 'modLevel', label: '改装程度', type: 'number', width: 100, sortable: false, filterable: true, required: false, isVisible: true, sortOrder: 11, options: [], unit: '' },
  { key: 'carCategory', label: '级别', type: 'text', width: 80, sortable: false, filterable: true, required: false, isVisible: false, sortOrder: 12, options: [], unit: '' },
  { key: 'origin', label: '产地', type: 'text', width: 80, sortable: false, filterable: true, required: false, isVisible: false, sortOrder: 13, options: [], unit: '' },
  { key: 'fuelType', label: '油电', type: 'text', width: 80, sortable: false, filterable: true, required: false, isVisible: false, sortOrder: 14, options: [], unit: '' },
  { key: 'link', label: '链接', type: 'link', width: 80, sortable: false, filterable: false, required: false, isVisible: true, sortOrder: 15, options: [], unit: '' },
];

/**
 * 默认筛选器配置
 */
const defaultFilters = [
  {
    key: 'carCategory',
    label: '级别',
    type: 'select',
    fieldKey: 'carCategory',
    options: [
      { label: 'S', value: 'S' },
      { label: 'A', value: 'A' },
      { label: 'B', value: 'B' },
      { label: 'C', value: 'C' },
    ],
  },
  {
    key: 'carSubCategory',
    label: '子分类',
    type: 'select',
    fieldKey: 'carSubCategory',
    options: [
      { label: 'A00级', value: 'A00级' },
      { label: 'A0级', value: 'A0级' },
      { label: 'A级', value: 'A级' },
      { label: 'B级', value: 'B级' },
      { label: 'C级', value: 'C级' },
      { label: '小型', value: '小型' },
      { label: '紧凑型', value: '紧凑型' },
      { label: '中型', value: '中型' },
      { label: '中大型', value: '中大型' },
      { label: '大型', value: '大型' },
    ],
  },
  {
    key: 'isMod',
    label: '改装',
    type: 'select',
    fieldKey: 'isMod',
    options: [
      { label: '原厂', value: '原厂' },
      { label: '改装', value: '改装' },
    ],
  },
  {
    key: 'fuelType',
    label: '动力',
    type: 'select',
    fieldKey: 'fuelType',
    options: [
      { label: '油', value: '油' },
      { label: '电', value: '电' },
      { label: '混动', value: '混动' },
    ],
  },
  {
    key: 'origin',
    label: '产地',
    type: 'select',
    fieldKey: 'origin',
    options: [
      { label: '国产', value: '国产' },
      { label: '合资', value: '合资' },
      { label: '进口', value: '进口' },
    ],
  },
];

/**
 * GET /api/columns/track/:trackId
 * 获取某赛道的表头配置（公开）
 */
const getByTrackId = async (req, res, next) => {
  try {
    const { trackId } = req.params;

    // 验证赛道存在
    const track = await Track.findById(trackId);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    let config = await ColumnConfig.findOne({ trackId });
    if (!config) {
      // 如果没有配置，自动创建默认配置
      config = await ColumnConfig.create({
        trackId,
        fields: defaultFields,
        filters: defaultFilters,
      });
    }
    // 注意：不对已有配置做 key 迁移，admin 自定义的 key 由 records API 输出层动态映射

    return success(res, config);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/columns/track/:trackId
 * 更新表头配置（需认证）
 */
const update = async (req, res, next) => {
  try {
    const { trackId } = req.params;
    const { fields, filters } = req.body;

    // 验证赛道存在
    const track = await Track.findById(trackId);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    let config = await ColumnConfig.findOne({ trackId });
    if (!config) {
      // 不存在则创建
      config = await ColumnConfig.create({
        trackId,
        fields: fields || defaultFields,
        filters: filters || defaultFilters,
      });
    } else {
      // 存在则更新
      if (fields) config.fields = fields;
      if (filters) config.filters = filters;
      await config.save();
    }

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'column_config',
      targetId: config._id,
      detail: { trackId, fieldsCount: fields?.length, filtersCount: filters?.length },
      ip: req.ip,
    });

    return success(res, config, '表头配置更新成功');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/columns/track/:trackId/reset
 * 重置为默认表头配置（需认证）
 */
const reset = async (req, res, next) => {
  try {
    const { trackId } = req.params;

    // 验证赛道存在
    const track = await Track.findById(trackId);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    let config = await ColumnConfig.findOne({ trackId });
    if (!config) {
      config = await ColumnConfig.create({
        trackId,
        fields: defaultFields,
        filters: defaultFilters,
      });
    } else {
      config.fields = defaultFields;
      config.filters = defaultFilters;
      await config.save();
    }

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'column_config',
      targetId: config._id,
      detail: { trackId, action: 'reset' },
      ip: req.ip,
    });

    return success(res, config, '表头配置已重置为默认');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getByTrackId,
  update,
  reset,
};
