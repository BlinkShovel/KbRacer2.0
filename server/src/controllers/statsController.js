/**
 * 统计控制器
 * 总览、排名、对比、分布等聚合统计
 */

const LapRecord = require('../models/LapRecord');
const Track = require('../models/Track');
const VisitLog = require('../models/VisitLog');
const mongoose = require('mongoose');
const { success, error } = require('../utils/response');

// 访问统计聚合使用的时区（保证按“中国自然日”分组）
const VISIT_TZ = 'Asia/Shanghai';

/** 返回今日 00:00（服务器本地时间）起始 Date */
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * GET /api/stats/overview
 * 总览数据（需认证）
 * 返回赛道数、记录数、车型数(distinct carName)、最近记录
 */
const getOverview = async (req, res, next) => {
  try {
    const [trackCount, recordCount, carNames, latestRecord] = await Promise.all([
      Track.countDocuments({ isActive: true }),
      LapRecord.countDocuments({ isPublished: true }),
      LapRecord.distinct('carName', { isPublished: true }),
      LapRecord.findOne({ isPublished: true })
        .sort({ createdAt: -1 })
        .populate('trackId', 'name')
        .select('carName trackId createdAt'),
    ]);

    // 最近导入次数（最近7天）
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentImports = await LapRecord.countDocuments({
      isPublished: true,
      createdAt: { $gte: sevenDaysAgo },
    });

    // 今日访问统计（PV / UV）与总 PV
    const todayStart = startOfToday();
    const [todayPv, todayUvAgg, totalPv] = await Promise.all([
      VisitLog.countDocuments({ createdAt: { $gte: todayStart } }),
      VisitLog.distinct('ip', { createdAt: { $gte: todayStart } }),
      VisitLog.countDocuments({}),
    ]);

    return success(res, {
      trackCount,
      recordCount,
      carCount: carNames.length,
      latestRecord: latestRecord ? {
        carName: latestRecord.carName,
        trackName: latestRecord.trackId?.name || '未知赛道',
        createdAt: latestRecord.createdAt,
      } : null,
      recentImports,
      todayPv,
      todayUv: todayUvAgg.length,
      totalPv,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/stats/ranking/:trackId
 * 某赛道圈速排名（公开）
 * 支持 top 和 category 参数
 */
const getRanking = async (req, res, next) => {
  try {
    const { trackId } = req.params;
    const top = parseInt(req.query.top, 10) || 10;
    const { category } = req.query;

    // 验证赛道存在
    const track = await Track.findById(trackId);
    if (!track) {
      return error(res, 404, '赛道不存在');
    }

    const query = { trackId, isPublished: true };
    if (category) {
      query.carCategory = category;
    }

    const records = await LapRecord.find(query)
      .sort({ lapTimeSeconds: 1, createdAt: 1 })
      .limit(top)
      .select('rank carName lapTime lapTimeSeconds horsepower price modLevel carCategory');

    return success(res, {
      track: {
        _id: track._id,
        name: track.name,
        slug: track.slug,
      },
      top,
      category: category || null,
      records,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/stats/compare
 * 多赛道/多车型对比数据（公开）
 * 通过 ids 参数查询多条记录
 */
const getCompare = async (req, res, next) => {
  try {
    const { ids } = req.query;
    if (!ids) {
      return error(res, 400, '请提供记录ID列表(ids参数，逗号分隔)');
    }

    const idArray = ids.split(',').map((id) => id.trim()).filter(Boolean);
    if (idArray.length === 0) {
      return error(res, 400, '记录ID列表不能为空');
    }

    const records = await LapRecord.find({ _id: { $in: idArray } })
      .populate('trackId', 'name slug location');

    // 按赛道分组
    const grouped = {};
    records.forEach((record) => {
      const trackKey = record.trackId?._id?.toString() || 'unknown';
      if (!grouped[trackKey]) {
        grouped[trackKey] = {
          track: record.trackId,
          records: [],
        };
      }
      grouped[trackKey].records.push(record);
    });

    return success(res, {
      total: records.length,
      comparison: Object.values(grouped),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/stats/distribution
 * 圈速/马力分布聚合统计（需认证）
 */
const getDistribution = async (req, res, next) => {
  try {
    const { trackId } = req.query;

    const matchStage = { isPublished: true };
    if (trackId) {
      matchStage.trackId = mongoose.Types.ObjectId.isValid(trackId)
        ? new mongoose.Types.ObjectId(trackId)
        : trackId;
    }

    // 圈速分布（按10秒区间分组）
    const lapTimeDistribution = await LapRecord.aggregate([
      { $match: matchStage },
      {
        $bucket: {
          groupBy: '$lapTimeSeconds',
          boundaries: [0, 50, 60, 70, 80, 90, 100, 120, 150, 200, 300],
          default: '200+',
          output: {
            count: { $sum: 1 },
            avgLapTime: { $avg: '$lapTimeSeconds' },
          },
        },
      },
    ]);

    // 马力分布（按100Ps区间分组）
    const horsepowerDistribution = await LapRecord.aggregate([
      { $match: matchStage },
      {
        $bucket: {
          groupBy: '$horsepower',
          boundaries: [0, 100, 200, 300, 400, 500, 600, 700, 1000],
          default: '1000+',
          output: {
            count: { $sum: 1 },
            avgHorsepower: { $avg: '$horsepower' },
          },
        },
      },
    ]);

    // 售价分布
    const priceDistribution = await LapRecord.aggregate([
      { $match: { ...matchStage, price: { $ne: null } } },
      {
        $bucket: {
          groupBy: '$price',
          boundaries: [0, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500, 1000],
          default: '1000+',
          output: {
            count: { $sum: 1 },
            avgPrice: { $avg: '$price' },
          },
        },
      },
    ]);

    // 动力类型分布
    const fuelTypeDistribution = await LapRecord.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$fuelType',
          count: { $sum: 1 },
        },
      },
    ]);

    return success(res, {
      lapTimeDistribution,
      horsepowerDistribution,
      priceDistribution,
      fuelTypeDistribution,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/stats/visits
 * 近 N 天访问趋势（需认证）
 * 返回每天的 PV/UV（总量）以及分页面 PV，用于折线图与分页面展示
 * query: days（默认30，最大90）
 */
const getVisitTrend = async (req, res, next) => {
  try {
    let days = parseInt(req.query.days, 10) || 30;
    if (days < 1) days = 1;
    if (days > 90) days = 90;

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));

    // 按天 + 页面聚合：PV=计数，UV=IP 去重
    const raw = await VisitLog.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: VISIT_TZ } },
            page: '$page',
          },
          pv: { $sum: 1 },
          ips: { $addToSet: '$ip' },
        },
      },
    ]);

    // 组织为按天的连续序列（补零）
    const dayMap = {};
    for (let i = 0; i < days; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      dayMap[key] = {
        date: key,
        pv: 0,
        uvSet: new Set(),
        home: 0,
        car_detail: 0,
      };
    }

    raw.forEach((r) => {
      const { date, page } = r._id;
      const day = dayMap[date];
      if (!day) return;
      day.pv += r.pv;
      if (page === 'home' || page === 'car_detail') day[page] += r.pv;
      (r.ips || []).forEach((ip) => day.uvSet.add(ip));
    });

    const trend = Object.values(dayMap).map((d) => ({
      date: d.date,
      pv: d.pv,
      uv: d.uvSet.size,
      homePv: d.home,
      carDetailPv: d.car_detail,
    }));

    // 汇总
    const totalPv = trend.reduce((s, d) => s + d.pv, 0);
    const totalHomePv = trend.reduce((s, d) => s + d.homePv, 0);
    const totalCarDetailPv = trend.reduce((s, d) => s + d.carDetailPv, 0);

    return success(res, {
      days,
      trend,
      summary: { totalPv, totalHomePv, totalCarDetailPv },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOverview,
  getRanking,
  getCompare,
  getDistribution,
  getVisitTrend,
};
