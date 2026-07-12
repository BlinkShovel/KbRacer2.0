/**
 * 迁移脚本：把历史 column_configs 中的 isMod 筛选项替换为 modLevel（"是否改装"）
 *
 * 背景：
 *   早期版本使用 isMod (String: '原厂' / '改装') 作为筛选项。
 *   新版本改为由 modLevel (Number: -1 / 0 / 1 / 2 / 3) 推导改装状态，
 *   isMod 字段已废弃。历史持久化的 column_configs 仍残留旧 isMod 项，
 *   导致前台"改装"筛选永远匹配不到数据。
 *
 * 执行：
 *   node src/scripts/migrateModFilter.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/kbracer';

const MOD_LEVEL_FILTER = {
  key: 'modLevel',
  label: '是否改装',
  type: 'select',
  fieldKey: 'modLevel',
  options: [
    { label: '改装', value: '>0' },
    { label: '原厂', value: '<=0' },
    { label: '轻度改装', value: 1 },
    { label: '中度改装', value: 2 },
    { label: '赛化改装', value: 3 },
  ],
};

async function migrate() {
  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB 已连接:', MONGODB_URI);

  const db = mongoose.connection.db;
  const col = db.collection('columnconfigs');

  const docs = await col.find({}).toArray();
  console.log(`共读取到 ${docs.length} 条赛道列配置`);

  let touched = 0;
  for (const doc of docs) {
    const filters = Array.isArray(doc.filters) ? doc.filters : [];
    const hadIsMod = filters.some(f => f.fieldKey === 'isMod' || f.key === 'isMod');
    const hadModLevel = filters.some(f => f.fieldKey === 'modLevel' || f.key === 'modLevel');

    // 移除旧 isMod 项
    let newFilters = filters.filter(f => f.fieldKey !== 'isMod' && f.key !== 'isMod');

    // 若已有 modLevel 项，更新为最新结构（label / options 统一）
    if (hadModLevel) {
      newFilters = newFilters.map(f =>
        (f.fieldKey === 'modLevel' || f.key === 'modLevel') ? MOD_LEVEL_FILTER : f
      );
    } else {
      // 若无 modLevel，插入到合适位置（紧跟 carCategory 后）
      const catIdx = newFilters.findIndex(f => f.fieldKey === 'carCategory');
      if (catIdx >= 0) newFilters.splice(catIdx + 1, 0, MOD_LEVEL_FILTER);
      else newFilters.push(MOD_LEVEL_FILTER);
    }

    const changed =
      hadIsMod ||
      !hadModLevel ||
      JSON.stringify(newFilters) !== JSON.stringify(filters);

    if (changed) {
      await col.updateOne({ _id: doc._id }, { $set: { filters: newFilters } });
      touched++;
      console.log(`[✓] trackId=${doc.trackId} ${hadIsMod ? '(移除isMod)' : ''} ${!hadModLevel ? '(新增modLevel)' : '(刷新modLevel)'}`);
    }
  }

  console.log(`\n迁移完成：共更新 ${touched} / ${docs.length} 条配置`);
  await mongoose.disconnect();
  console.log('已断开连接');
}

migrate().catch(err => {
  console.error('迁移失败:', err);
  process.exit(1);
});
