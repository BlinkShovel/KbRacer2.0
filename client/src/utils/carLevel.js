/**
 * 车型级别分组映射（前台筛选 + 后管录入共用单一数据源）
 *
 * 数据库现状：LapRecord.carCategory 直接存储编码 value
 * （如 A00 / A0 / A / B / C / D / SUV1..SUV5 / MPV / S），
 * carSubCategory 字段弃用（历史数据为空）。
 * 因此级别选择器的 value 与 carCategory 存储值一一对应。
 */

// 分组结构：用于渲染 <optgroup> / <el-option-group>
export const CAR_LEVEL_GROUPS = [
  { value: 'MPV', label: 'MPV' },
  { value: 'S', label: '跑车' },
  {
    label: '轿车',
    options: [
      { value: '0', label: '所有轿车' },
      { value: 'A00', label: 'A00级' },
      { value: 'A0', label: 'A0级' },
      { value: 'A', label: 'A级' },
      { value: 'B', label: 'B级' },
      { value: 'C', label: 'C级' },
      { value: 'D', label: 'D级' },
    ],
  },
  {
    label: 'SUV',
    options: [
      { value: 'SUV', label: '所有SUV' },
      { value: 'SUV1', label: '小型' },
      { value: 'SUV2', label: '紧凑型' },
      { value: 'SUV3', label: '中型' },
      { value: 'SUV4', label: '中大型' },
      { value: 'SUV5', label: '大型' },
    ],
  },
]

// 轿车 / SUV 组内的具体级别 value（用于“所有轿车 / 所有SUV”聚合筛选）
export const SEDAN_LEVEL_VALUES = ['A00', 'A0', 'A', 'B', 'C', 'D']
export const SUV_LEVEL_VALUES = ['SUV', 'SUV1', 'SUV2', 'SUV3', 'SUV4', 'SUV5']

/**
 * 前台筛选：判断记录是否匹配所选 level value
 * - '0'（所有轿车）：carCategory 属于轿车组
 * - 'SUV'（所有SUV）：carCategory 属于 SUV 组
 * - 其它具体级别：carCategory 精确等于该 value
 */
export function matchLevel(record, levelValue) {
  if (!levelValue || levelValue === 'all') return true
  const cat = record.carCategory
  if (levelValue === '0') return SEDAN_LEVEL_VALUES.includes(cat)
  if (levelValue === 'SUV') return SUV_LEVEL_VALUES.includes(cat)
  return cat === levelValue
}
