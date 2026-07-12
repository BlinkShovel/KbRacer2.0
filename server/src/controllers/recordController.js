/**
 * 圈速记录控制器
 * CRUD + 批量操作 + 导入导出 + rank 自动计算
 */

const fs = require('fs');
const LapRecord = require('../models/LapRecord');
const Track = require('../models/Track');
const Country = require('../models/Country');
const ColumnConfig = require('../models/ColumnConfig');
const OperationLog = require('../models/OperationLog');
const { success, error } = require('../utils/response');
const { parsePagination, paginateResponse } = require('../utils/pagination');

/**
 * 字段别名映射表：各种可能的 key → LapRecord 模型字段名
 * 用于将 admin 配置的自定义 key 动态映射到实际数据字段
 */
const FIELD_ALIASES = {
  'car': 'carName',
  'hp': 'horsepower',
  'hp_content': 'horsepowerText',
  'speed': 'lapTimeSeconds',
  'lapTime': 'lapTimeSeconds',
  'tyre': 'tire',
  'Powertrain': 'powertrain',
  'limit': 'topSpeed',
  'accelerate': 'acceleration0100',
  'mods': 'modLevel',
  'year': 'note',
};

/**
 * 从马力文本中提取数值（提取所有数字求和）
 * "200+30" → 230, "200" → 200
 */
function parseHorsepower(text) {
  if (!text) return null;
  const nums = String(text).match(/\d+(\.\d+)?/g);
  if (!nums) return null;
  return nums.reduce((sum, n) => sum + parseFloat(n), 0);
}

/**
 * 重新计算指定赛道的所有记录排名
 * 规则：isPublished=true 的记录按 lapTimeSeconds 升序 + createdAt 升序排列
 */
async function recalculateRanks(trackId) {
  const records = await LapRecord.find({ trackId, isPublished: true })
    .sort({ lapTimeSeconds: 1, createdAt: 1 });
  const bulkOps = records.map((record, index) => ({
    updateOne: {
      filter: { _id: record._id },
      update: { rank: index + 1 },
    },
  }));
  if (bulkOps.length > 0) {
    await LapRecord.bulkWrite(bulkOps);
  }
}

/**
 * 解析圈速字符串为秒数
 * "1:15.23" → 75.23, "56.23" → 56.23
 */
function parseLapTimeToSeconds(lapTimeStr) {
  if (typeof lapTimeStr === 'number') return lapTimeStr;
  if (typeof lapTimeStr !== 'string') return null;
  const parts = lapTimeStr.split(':');
  if (parts.length === 2) {
    return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
  }
  return parseFloat(lapTimeStr);
}

/**
 * GET /api/records
 * 获取记录列表（必须传 trackId）
 */
const getAll = async (req, res, next) => {
  try {
    const { trackId } = req.query;
    if (!trackId) {
      return error(res, 400, '赛道ID(trackId)为必填参数');
    }

    const { page, pageSize, skip, limit } = parsePagination(req.query);
    const {
      keyword, sortBy, sortOrder,
      carCategory, carSubCategory, modLevel, fuelType, origin,
      minLapTime, maxLapTime, isPublished,
    } = req.query;

    // 构建查询条件
    const query = { trackId };
    if (keyword) {
      query.carName = { $regex: keyword, $options: 'i' };
    }
    if (carCategory) query.carCategory = carCategory;
    if (carSubCategory) query.carSubCategory = carSubCategory;
    if (modLevel !== undefined && modLevel !== '') {
      const level = Number(modLevel);
      if (!Number.isNaN(level)) query.modLevel = level;
    }
    if (fuelType) query.fuelType = fuelType;
    if (origin) query.origin = origin;
    if (isPublished !== undefined) query.isPublished = isPublished === 'true';
    if (minLapTime || maxLapTime) {
      query.lapTimeSeconds = {};
      if (minLapTime) query.lapTimeSeconds.$gte = parseFloat(minLapTime);
      if (maxLapTime) query.lapTimeSeconds.$lte = parseFloat(maxLapTime);
    }

    // 排序（支持别名 key 转模型字段名）
    const sortField = FIELD_ALIASES[sortBy] || sortBy || 'lapTimeSeconds';
    const sortDirection = sortOrder === 'desc' ? -1 : 1;
    const sortObj = { [sortField]: sortDirection };

    const [total, list, columnConfig] = await Promise.all([
      LapRecord.countDocuments(query),
      LapRecord.find(query).populate('countryId').sort(sortObj).skip(skip).limit(limit),
      ColumnConfig.findOne({ trackId }),
    ]);

    // 动态字段映射：根据 columnConfig 的 key 配置，将模型字段值复制到 admin 配置的 key
    let mappedList = list;
    if (columnConfig && columnConfig.fields) {
      mappedList = list.map(record => {
        const obj = record.toObject();
        for (const field of columnConfig.fields) {
          if (!field.isVisible) continue;
          const key = field.key;
          // 如果 record 中没有该 key，尝试从别名映射中查找对应的模型字段
          if (obj[key] === undefined && FIELD_ALIASES[key]) {
            const modelField = FIELD_ALIASES[key];
            obj[key] = obj[modelField];
            // 圈速特殊处理：如果自定义 key 对应 lapTimeSeconds，确保输出格式化字符串
            if (modelField === 'lapTimeSeconds' && obj.lapTimeSeconds != null) {
              const mins = Math.floor(obj.lapTimeSeconds / 60);
              const secs = (obj.lapTimeSeconds % 60).toFixed(2);
              obj[key] = `${mins}:${secs.padStart(5, '0')}`;
              // 保留原始数值供排序使用
              obj.lapTimeSeconds = obj.lapTimeSeconds;
            }
            // 马力特殊处理：如果有 horsepowerText，输出文本版本
            if (modelField === 'horsepower' && obj.horsepowerText) {
              obj[key] = obj.horsepowerText;
            }
          }
        }
        return obj;
      });
    }

    return success(res, paginateResponse(mappedList, total, page, pageSize));
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/records/:id
 * 获取单条记录
 */
const getById = async (req, res, next) => {
  try {
    const record = await LapRecord.findById(req.params.id).populate('countryId');
    if (!record) {
      return error(res, 404, '记录不存在');
    }
    return success(res, record);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/records
 * 创建记录（需认证）
 */
const create = async (req, res, next) => {
  try {
    const recordData = {
      ...req.body,
      createdBy: req.user.id,
      updatedBy: req.user.id,
    };

    // 马力文本自动计算数值
    if (recordData.horsepowerText && recordData.horsepower === undefined) {
      const parsed = parseHorsepower(recordData.horsepowerText);
      if (parsed !== null) recordData.horsepower = parsed;
    }

    const record = await LapRecord.create(recordData);

    // 重新计算排名
    await recalculateRanks(record.trackId);

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'create',
      targetType: 'lap_record',
      targetId: record._id,
      detail: { data: req.body },
      ip: req.ip,
    });

    // 重新查询以获取更新后的 rank
    const updatedRecord = await LapRecord.findById(record._id);

    return success(res, updatedRecord, '创建成功');
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/records/:id
 * 更新记录（需认证）
 */
const update = async (req, res, next) => {
  try {
    const record = await LapRecord.findById(req.params.id);
    if (!record) {
      return error(res, 404, '记录不存在');
    }

    const allowedFields = [
      'carName', 'price', 'horsepower', 'horsepowerText', 'lapTimeSeconds',
      'tire', 'temperature', 'powertrain', 'topSpeed', 'acceleration0100',
      'modLevel', 'link', 'linkTitle', 'driver', 'carImage',
      'carCategory', 'carSubCategory', 'isMod', 'fuelType', 'origin',
      'countryId', 'isPublished', 'note',
    ];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        record[field] = req.body[field];
      }
    });
    // 马力文本自动计算数值
    if (req.body.horsepowerText && req.body.horsepower === undefined) {
      const parsed = parseHorsepower(req.body.horsepowerText);
      if (parsed !== null) record.horsepower = parsed;
    }
    record.updatedBy = req.user.id;

    await record.save();

    // 重新计算排名
    await recalculateRanks(record.trackId);

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'lap_record',
      targetId: record._id,
      detail: { data: req.body },
      ip: req.ip,
    });

    const updatedRecord = await LapRecord.findById(record._id);
    return success(res, updatedRecord, '更新成功');
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/records/:id
 * 删除记录（需认证）
 */
const deleteRecord = async (req, res, next) => {
  try {
    const record = await LapRecord.findById(req.params.id);
    if (!record) {
      return error(res, 404, '记录不存在');
    }

    const trackId = record.trackId;
    await record.deleteOne();

    // 重新计算排名
    await recalculateRanks(trackId);

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'delete',
      targetType: 'lap_record',
      targetId: req.params.id,
      detail: { carName: record.carName },
      ip: req.ip,
    });

    return success(res, null, '删除成功');
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/records/batch
 * 批量创建记录（需认证）
 */
const batchCreate = async (req, res, next) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      return error(res, 400, 'records 数组不能为空');
    }

    const docs = records.map((item) => ({
      ...item,
      createdBy: req.user.id,
      updatedBy: req.user.id,
    }));

    const createdRecords = await LapRecord.insertMany(docs);

    // 获取 trackId 重新计算排名（假设同一批次同一赛道）
    const trackIds = [...new Set(docs.map((d) => d.trackId).filter(Boolean))];
    for (const trackId of trackIds) {
      await recalculateRanks(trackId);
    }

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'create',
      targetType: 'lap_record',
      detail: { count: createdRecords.length, action: 'batch_create' },
      ip: req.ip,
    });

    return success(res, createdRecords, `批量创建成功，共 ${createdRecords.length} 条`);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/records/batch
 * 批量更新记录（需认证）
 */
const batchUpdate = async (req, res, next) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      return error(res, 400, 'records 数组不能为空');
    }

    const results = [];
    const trackIds = new Set();

    for (const item of records) {
      if (!item._id) continue;
      const record = await LapRecord.findById(item._id);
      if (!record) continue;

      const allowedFields = [
        'carName', 'price', 'horsepower', 'horsepowerText', 'lapTimeSeconds',
        'tire', 'temperature', 'powertrain', 'topSpeed', 'acceleration0100',
        'modLevel', 'link', 'linkTitle', 'driver', 'carImage',
        'carCategory', 'carSubCategory', 'isMod', 'fuelType', 'origin',
        'countryId', 'isPublished', 'note',
      ];
      allowedFields.forEach((field) => {
        if (item[field] !== undefined) {
          record[field] = item[field];
        }
      });
      // 马力文本自动计算数值
      if (item.horsepowerText && item.horsepower === undefined) {
        const parsed = parseHorsepower(item.horsepowerText);
        if (parsed !== null) record.horsepower = parsed;
      }
      record.updatedBy = req.user.id;
      await record.save();
      trackIds.add(record.trackId.toString());
      results.push(record);
    }

    // 重新计算排名
    for (const trackId of trackIds) {
      await recalculateRanks(trackId);
    }

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'update',
      targetType: 'lap_record',
      detail: { count: results.length, action: 'batch_update' },
      ip: req.ip,
    });

    return success(res, results, `批量更新成功，共 ${results.length} 条`);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/records/batch
 * 批量删除记录（需认证）
 * body: { ids: [...] }
 */
const batchDelete = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return error(res, 400, 'ids 数组不能为空');
    }

    // 获取要删除记录的赛道ID
    const records = await LapRecord.find({ _id: { $in: ids } });
    const trackIds = new Set(records.map((r) => r.trackId.toString()));

    await LapRecord.deleteMany({ _id: { $in: ids } });

    // 重新计算排名
    for (const trackId of trackIds) {
      await recalculateRanks(trackId);
    }

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'delete',
      targetType: 'lap_record',
      detail: { ids, count: ids.length, action: 'batch_delete' },
      ip: req.ip,
    });

    return success(res, null, `批量删除成功，共 ${ids.length} 条`);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/records/import
 * 导入 JSON 文件（需认证，multipart/form-data）
 * 固定字段映射导入
 */
const importRecords = async (req, res, next) => {
  try {
    if (!req.file) {
      return error(res, 400, '请上传 JSON 文件');
    }

    const trackId = req.body.trackId;
    if (!trackId) {
      return error(res, 400, '目标赛道ID(trackId)为必填项');
    }

    // 验证赛道存在
    const track = await Track.findById(trackId);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    // 解析 JSON 文件
    let jsonData;
    try {
      const fileContent = fs.readFileSync(req.file.path, 'utf-8');
      jsonData = JSON.parse(fileContent);
    } catch (parseErr) {
      return error(res, 400, 'JSON 文件格式错误，无法解析');
    }

    // 支持数组或对象中的 data/records 字段
    let recordArray = [];
    if (Array.isArray(jsonData)) {
      recordArray = jsonData;
    } else if (jsonData.data && Array.isArray(jsonData.data)) {
      recordArray = jsonData.data;
    } else if (jsonData.records && Array.isArray(jsonData.records)) {
      recordArray = jsonData.records;
    } else {
      return error(res, 400, 'JSON 文件内容应为数组或包含 data/records 数组的对象');
    }

    // 字段映射：中文/英文/自定义 key → schema 字段名（同时支持多种命名）
    const fieldMapping = {
      // 排名
      '排名': { field: 'rank', type: 'number' },
      'rank': { field: 'rank', type: 'number' },
      // 车型
      '车型': { field: 'carName', type: 'string' },
      'carName': { field: 'carName', type: 'string' },
      'car': { field: 'carName', type: 'string' },
      // 售价
      '售价(万)': { field: 'price', type: 'number' },
      '售价': { field: 'price', type: 'number' },
      'price': { field: 'price', type: 'number' },
      // 马力
      '马力(Ps)': { field: 'horsepower', type: 'number' },
      '马力': { field: 'horsepower', type: 'number' },
      'horsepower': { field: 'horsepower', type: 'number' },
      'hp': { field: 'horsepower', type: 'number' },
      'hp_content': { field: 'horsepowerText', type: 'string' },
      // 圈速（秒数）
      '圈速': { field: 'lapTimeSeconds', type: 'lapTime' },
      'lapTimeSeconds': { field: 'lapTimeSeconds', type: 'lapTime' },
      'speed': { field: 'lapTimeSeconds', type: 'lapTime' },
      // 圈速（格式化字符串，如 "1:05.32"）
      'lapTime': { field: 'lapTimeSeconds', type: 'lapTime' },
      // 轮胎
      '轮胎': { field: 'tire', type: 'string' },
      'tire': { field: 'tire', type: 'string' },
      'tyre': { field: 'tire', type: 'string' },
      // 气温
      '气温(℃)': { field: 'temperature', type: 'number' },
      '气温': { field: 'temperature', type: 'number' },
      'temperature': { field: 'temperature', type: 'number' },
      // 动力总成
      '动力总成': { field: 'powertrain', type: 'string' },
      'powertrain': { field: 'powertrain', type: 'string' },
      'Powertrain': { field: 'powertrain', type: 'string' },
      // 尾速
      '尾速(km/h)': { field: 'topSpeed', type: 'number' },
      '尾速': { field: 'topSpeed', type: 'number' },
      'topSpeed': { field: 'topSpeed', type: 'number' },
      'limit': { field: 'topSpeed', type: 'number' },
      // 0-100加速
      '0-100': { field: 'acceleration0100', type: 'number' },
      '0-100加速': { field: 'acceleration0100', type: 'number' },
      'acceleration0100': { field: 'acceleration0100', type: 'number' },
      'accelerate': { field: 'acceleration0100', type: 'number' },
      // 改装程度
      '改装程度': { field: 'modLevel', type: 'number' },
      'modLevel': { field: 'modLevel', type: 'number' },
      'mods': { field: 'modLevel', type: 'number' },
      // 是否改装
      '是否改装': { field: 'isMod', type: 'string' },
      'isMod': { field: 'isMod', type: 'string' },
      // 链接（B站视频）
      '链接': { field: 'link', type: 'string' },
      'link': { field: 'link', type: 'string' },
      'BID': { field: 'link', type: 'bilibili' },
      // 链接标题
      '链接标题': { field: 'linkTitle', type: 'string' },
      'linkTitle': { field: 'linkTitle', type: 'string' },
      'Btitle': { field: 'linkTitle', type: 'string' },
      // 车手
      '车手': { field: 'driver', type: 'string' },
      'driver': { field: 'driver', type: 'string' },
      // 图片
      '图片': { field: 'carImage', type: 'string' },
      'carImage': { field: 'carImage', type: 'string' },
      // 级别
      '级别': { field: 'carCategory', type: 'string' },
      'carCategory': { field: 'carCategory', type: 'string' },
      'lv': { field: 'carCategory', type: 'string' },
      // 子分类
      '子分类': { field: 'carSubCategory', type: 'string' },
      'carSubCategory': { field: 'carSubCategory', type: 'string' },
      // 产地
      '产地': { field: 'origin', type: 'string' },
      'origin': { field: 'origin', type: 'string' },
      'producer': { field: 'origin', type: 'producer' },
      // 国籍
      '国籍': { field: 'countryId', type: 'country' },
      'countryId': { field: 'countryId', type: 'string' },
      'nationality': { field: 'countryId', type: 'country_code' },
      // 油电
      '油电': { field: 'fuelType', type: 'string' },
      'fuelType': { field: 'fuelType', type: 'string' },
      'powerType': { field: 'fuelType', type: 'powerType' },
      // 备注
      '备注': { field: 'note', type: 'string' },
      'note': { field: 'note', type: 'string' },
      // 年份（存入备注）
      'year': { field: 'note', type: 'year_note' },
    };

    // 预加载国籍名称+代码→ID映射
    const countries = await Country.find({});
    const countryNameMap = {};
    const countryCodeMap = {};
    countries.forEach(c => {
      countryNameMap[c.name] = c._id;
      if (c.code) countryCodeMap[c.code.toUpperCase()] = c._id;
    });

    // 将原始数据映射为 LapRecord 文档
    const docs = [];
    for (const item of recordArray) {
      const doc = {
        trackId,
        createdBy: req.user.id,
        updatedBy: req.user.id,
        isPublished: true,
      };

      for (const [key, value] of Object.entries(item)) {
        // 优先检查中文映射
        if (fieldMapping[key]) {
          const mapping = fieldMapping[key];
          if (mapping.type === 'lapTime') {
            // 圈速需要从字符串解析为秒数
            const seconds = parseLapTimeToSeconds(value);
            if (seconds !== null && !isNaN(seconds)) {
              doc.lapTimeSeconds = seconds;
            }
          } else if (mapping.type === 'country') {
            // 国籍名称→ObjectId
            const countryId = countryNameMap[String(value)];
            if (countryId) {
              doc.countryId = countryId;
            }
          } else if (mapping.type === 'country_code') {
            // 国籍代码（如 "DE"、"CN"）→ObjectId
            const countryId = countryCodeMap[String(value).toUpperCase()];
            if (countryId) {
              doc.countryId = countryId;
            }
          } else if (mapping.type === 'bilibili') {
            // B站视频ID → 完整链接
            const bvId = String(value).trim();
            if (bvId && bvId !== '--') {
              doc.link = `https://www.bilibili.com/video/${bvId}`;
            }
          } else if (mapping.type === 'producer') {
            // 产地代码 → 中文: 0=国产, 1=合资, 2=进口
            const producerMap = { '0': '国产', '1': '合资', '2': '进口' };
            doc.origin = producerMap[String(value)] || String(value);
          } else if (mapping.type === 'powerType') {
            // 动力类型: 0=油, 1=电, 2=混动
            const powerMap = { '0': '油', '1': '电', '2': '混动' };
            doc.fuelType = powerMap[String(value)] || String(value);
          } else if (mapping.type === 'year_note') {
            // 年份存入备注（不覆盖已有备注）
            if (value && value !== '--' && !doc.note) {
              doc.note = `${value}款`;
            }
          } else if (mapping.type === 'number') {
            const num = parseFloat(value);
            if (!isNaN(num)) {
              doc[mapping.field] = num;
            }
          } else if (value !== null && value !== undefined) {
            doc[mapping.field] = String(value);
          }
        } else if (Object.prototype.hasOwnProperty.call(LapRecord.schema.paths, key)) {
          // 未在映射中但属于 schema 字段，做基本类型转换
          const schemaType = LapRecord.schema.paths[key].instance;
          if (schemaType === 'Number') {
            const num = parseFloat(value);
            if (!isNaN(num)) doc[key] = num;
          } else if (schemaType === 'Boolean') {
            doc[key] = value === true || value === 'true';
          } else if (value !== null && value !== undefined) {
            doc[key] = String(value);
          }
        }
      }

      // 马力文本自动计算数值
      if (doc.horsepowerText && doc.horsepower === undefined) {
        const parsed = parseHorsepower(doc.horsepowerText);
        if (parsed !== null) doc.horsepower = parsed;
      }

      // 必填字段检查
      if (doc.carName && doc.lapTimeSeconds) {
        docs.push(doc);
      }
    }

    if (docs.length === 0) {
      return error(res, 400, '未找到有效的圈速记录数据');
    }

    // 批量插入
    const createdRecords = await LapRecord.insertMany(docs);

    // 重新计算排名
    await recalculateRanks(trackId);

    // 删除临时上传的文件
    try {
      fs.unlinkSync(req.file.path);
    } catch (e) {
      // 忽略文件删除错误
    }

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'import',
      targetType: 'lap_record',
      targetId: trackId,
      detail: { count: createdRecords.length, trackId },
      ip: req.ip,
    });

    return success(res, {
      imported: createdRecords.length,
      total: recordArray.length,
      trackId,
    }, `导入成功，共导入 ${createdRecords.length} 条记录`);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/records/export/:trackId
 * 按赛道导出记录为 JSON（需认证）
 */
const exportRecords = async (req, res, next) => {
  try {
    const { trackId } = req.params;
    const track = await Track.findById(trackId);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    const records = await LapRecord.find({ trackId }).sort({ lapTimeSeconds: 1 });

    // 记录操作日志
    await OperationLog.create({
      userId: req.user.id,
      action: 'export',
      targetType: 'lap_record',
      targetId: trackId,
      detail: { count: records.length, trackName: track.name },
      ip: req.ip,
    });

    // 设置下载响应头
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${track.slug || trackId}.json"`);

    return success(res, {
      track: {
        _id: track._id,
        name: track.name,
        slug: track.slug,
        location: track.location,
        length: track.length,
      },
      records,
      exportedAt: new Date().toISOString(),
      totalRecords: records.length,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteRecord,
  batchCreate,
  batchUpdate,
  batchDelete,
  importRecords,
  exportRecords,
  recalculateRanks,
};
