<template>
  <div class="kb-page">
    <!-- 顶部导航栏 (深蓝渐变 + 内嵌筛选) -->
    <header class="kb-header">
      <div class="kb-header-inner">
        <div class="kb-brand">
          <div class="kb-logo">
            <!-- <span class="kb-logo-text">KBRACER</span> -->
             <img :src="kbLogo">
          </div>
          <div class="kb-title-area">
            <h1 class="kb-title">键盘车神<span class="kb-title-accent">教</span>圈速榜</h1>
            <p class="kb-subtitle">传说中的偶像派车评人教主的真实圈速榜单</p>
          </div>
        </div>
        <div class="kb-filters-inline">
          <input v-model="keyword" class="kb-search" placeholder="搜索车型" @input="debouncedFetch" />
          <select v-model="levelValue" class="kb-select" @change="debouncedFetch">
            <option value="">级别</option>
            <template v-for="g in CAR_LEVEL_GROUPS" :key="g.label || g.value">
              <optgroup v-if="g.options" :label="g.label">
                <option v-for="o in g.options" :key="o.value" :value="o.value">{{ o.label }}</option>
              </optgroup>
              <option v-else :value="g.value">{{ g.label }}</option>
            </template>
          </select>
          <template v-for="f in allFilters" :key="f.key">
            <select v-model="filterValues[f.fieldKey]" class="kb-select" @change="debouncedFetch">
              <option value="">{{ f.label }}</option>
              <option v-for="opt in f.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
          </template>
          <button v-if="hasActiveFilters" class="kb-reset-btn" @click="resetFilters">重置</button>
        </div>
      </div>
    </header>

    <!-- Tab 切换赛道 -->
    <div class="kb-tab-bar">
      <div class="kb-tab-bar-inner">
        <button
          v-for="t in trackList" :key="t._id"
          class="kb-tab" :class="{ active: activeTab === t._id }"
          @click="handleTabClick(t._id)"
        >{{ t.name }}</button>
      </div>
    </div>

    <!-- 数据表格 -->
    <main class="kb-main" v-loading="loading">
      <!-- PK 对比区（固定在表格上方） -->
      <div v-if="pinnedRecords.length > 0" class="kb-pk-section">
        <div class="kb-pk-header">
          <span class="kb-pk-title">PK 对比 ({{ pinnedRecords.length }})</span>
          <button class="kb-pk-clear" @click="clearPins">清空</button>
        </div>
        <div class="kb-pk-table-wrap">
        <table class="kb-table">
          <thead>
            <tr>
              <th class="col-pk">PK</th>
              <th v-for="col in visibleColumns" :key="col.key"
                :class="[isLapTimeCol(col) ? 'col-lap' : '']"
              >{{ col.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in pinnedRecords" :key="'pk-' + row._id"
              :style="getRowStyle(row)" class="kb-row-pk"
            >
              <td class="col-pk-cell">
                <button class="kb-pk-btn active" @click="togglePin(row._id)" title="移除对比">✕</button>
              </td>
              <td v-for="col in visibleColumns" :key="col.key"
                :class="getColCellClass(col)"
              >
                <span v-if="getModelKey(col.key) === 'rank' || col.type === 'auto_rank'" class="cell-rank">{{ row.rank }}</span>
                <span v-else-if="isLapTimeCol(col)" class="cell-laptime">
                  {{ col.key === 'lapTimeSeconds' ? formatLapTime(row.lapTimeSeconds) : row[col.key] }}
                </span>
                <span v-else-if="isCarNameCol(col)" class="cell-car">
                  <img v-if="row.countryId?.flagUrl" :src="row.countryId.flagUrl" class="cell-flag" />
                  <span v-else-if="getCountryFlag(row)" class="cell-flag-emoji">{{ getCountryFlag(row) }}</span>
                  <router-link :to="`/car/${row._id}`" class="cell-car-link">{{ row.carName }}</router-link>
                </span>
                <span v-else>{{ row[col.key] ?? '--' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>

      <div class="kb-table-wrap">
        <table class="kb-table">
          <thead>
            <tr>
              <th class="col-pk">PK</th>
              <th v-for="col in visibleColumns" :key="col.key"
                :class="[
                  isLapTimeCol(col) ? 'col-lap' : '',
                  col.sortable ? 'sortable' : '',
                  sortBy === getModelKey(col.key) ? 'sorted' : ''
                ]"
                @click="col.sortable && toggleSort(col)"
              >
                {{ col.label }}
                <span v-if="col.sortable" class="sort-arrow">
                  <span v-if="sortBy === getModelKey(col.key)">
                    {{ sortOrder === 'asc' ? '▲' : '▼' }}
                  </span>
                  <span v-else class="sort-neutral">⇅</span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="tableData.length === 0">
              <td :colspan="visibleColumns.length + 1" class="kb-empty">暂无圈速记录</td>
            </tr>
            <tr v-for="row in tableData" :key="row._id"
              :class="[getRowClass(row), isPinned(row._id) ? 'kb-row-pinned' : '']"
              :style="getRowStyle(row)"
            >
              <td class="col-pk-cell">
                <button
                  class="kb-pk-btn" :class="{ active: isPinned(row._id) }"
                  @click="togglePin(row._id)"
                  :title="isPinned(row._id) ? '移除对比' : '加入PK对比'"
                >{{ isPinned(row._id) ? '✕' : '+' }}</button>
              </td>
              <td v-for="col in visibleColumns" :key="col.key"
                :class="getColCellClass(col)"
              >
                <!-- 排名 -->
                <span v-if="getModelKey(col.key) === 'rank' || col.type === 'auto_rank'" class="cell-rank">
                  {{ row.rank }}
                </span>
                <!-- 圈速 -->
                <span v-else-if="isLapTimeCol(col)" class="cell-laptime">
                  {{ col.key === 'lapTimeSeconds' ? formatLapTime(row.lapTimeSeconds) : row[col.key] }}
                </span>
                <!-- 车型 (带国旗) -->
                <span v-else-if="isCarNameCol(col)" class="cell-car">
                  <img v-if="row.countryId?.flagUrl" :src="row.countryId.flagUrl" class="cell-flag" />
                  <span v-else-if="getCountryFlag(row)" class="cell-flag-emoji">{{ getCountryFlag(row) }}</span>
                  <router-link :to="`/car/${row._id}`" class="cell-car-link">{{ row.carName }}</router-link>
                </span>
                <!-- 国籍 -->
                <span v-else-if="col.type === 'country'" class="cell-country">
                  <img v-if="row.countryId?.flagUrl" :src="row.countryId.flagUrl" class="cell-flag" />
                  {{ row.countryId?.name || '-' }}
                </span>
                <!-- 链接 -->
                <a v-else-if="(col.type === 'link' || col.key === 'link') && row.link"
                  :href="row.link" target="_blank" rel="noopener" class="cell-link"
                  :title="row.linkTitle || ''"
                >{{ row.linkTitle || '查看' }}</a>
                <!-- 图片 -->
                <img v-else-if="col.type === 'image' && row[col.key]" :src="row[col.key]" class="cell-img" />
                <!-- 自定义值映射（如改装程度 0/1/2/3 → 原厂/轻度/…） -->
                <span v-else-if="col.enableValueMap && col.options && col.options.length">
                  {{ mapFieldValue(col, row[col.key]) }}
                </span>
                <!-- 数字+单位 -->
                <span v-else-if="col.type === 'number'">
                  {{ row[col.key] ?? '--' }}<span v-if="row[col.key] != null && col.unit" class="cell-unit">{{ col.unit }}</span>
                </span>
                <!-- 数值+文本（如马力 200+30） -->
                <span v-else-if="col.type === 'number_text'">{{ row[col.key] ?? '--' }}</span>
                <!-- 默认文本 -->
                <span v-else>{{ row[col.key] ?? '--' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>


    </main>

    <!-- 底部说明 -->
    <footer class="kb-footer">
      <div class="kb-guide-toggle" @click="guideVisible = !guideVisible">
        <span>圈速榜说明书</span>
        <span>{{ guideVisible ? '▲' : '▼' }}</span>
      </div>
      <div class="kb-guide-content" v-if="guideVisible">
        <section>
          <h4>1. 改装程度</h4>
          <p>改装程度分【0】【1】【2】【3】【-1】</p>
          <p>【0】包括原厂车和只更换轮胎刹车以及心情件的车。轮胎不能有太越级的提升。</p>
          <p>【1】轻度改装，轮胎、轮毂、避震、刹车、进排气、ECU等，不能改装引擎和波箱内部结构，不能使用R胎。</p>
          <p>【2】中度改装，引擎改装如腹内锻造、大涡轮、扩缸。传动系统改装如LSD+大尾牙。可以使用热熔胎。</p>
          <p>【3】赛化改装。无限制，专业赛车，移植性能机，序列式，改变悬挂结构等。</p>
          <p>【-1】一般指使用了比原厂规格更低的轮胎，或者副驾带人（额外负重）。</p>
        </section>
        <section>
          <h4>2. 气温</h4>
          <p>最出圈速的气温是轮胎能够起温，且进气温度低。我会尽量选在10-25℃进行测试。</p>
          <p>气温过高：空气密度低，马力小于200ps的自吸引擎或涡轮买菜车圈速会变慢。30℃以上会有0.X秒甚至超1s的差距。</p>
          <p>气温过低：热熔胎在低温环境中无法进入工作温度。普通运动轮胎在0℃可正常工作。</p>
        </section>
        <section>
          <h4>3. 轮胎磨损</h4>
          <p>测试车辆大多数来自白嫖，有的车借来时轮胎已有严重磨损或年份过久，会影响圈速。</p>
        </section>
        <section>
          <h4>4. 尾速</h4>
          <p>赛道尾速是指赛道中能达到的最高速度，一般在最长的直线中诞生。尾速受动力水准和弯道性能共同影响。</p>
        </section>
        <section>
          <h4>5. 为什么我要动态起步</h4>
          <p>Hot Lap（飞行圈），指非静止起步的全力最快圈，是大家约定俗成进行圈速测试的方式。</p>
        </section>
      </div>
      <div class="kb-copyright">键盘车神教圈速榜 © 2026</div>
      <div class="kb-copyright">京ICP备2026041853号-1</div>
    </footer>

    <!-- 说明弹窗(移动端) -->
    <el-dialog v-model="guideDialogVisible" title="圈速榜说明书" width="90vw" top="5vh" class="guide-dialog-mobile">
      <div class="guide-content">
        <h4>改装程度</h4>
        <p>-1：低规格轮胎/额外负重；0：原厂/换胎刹车心情件；1：轻度改装；2：中度改装；3：赛化改装</p>
        <h4>气温影响</h4>
        <p>最佳 10-25℃。高温影响自吸和小马力涡轮车，低温影响热熔胎发挥。</p>
        <h4>轮胎磨损</h4>
        <p>部分测试车轮胎有磨损或年份过久，会影响圈速成绩。</p>
        <h4>尾速说明</h4>
        <p>赛道最高速度，受动力和弯道性能影响。</p>
        <h4>动态起步</h4>
        <p>采用 Hot Lap（飞行圈）方式，非静止起步。</p>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { trackApi } from '@/api/track'
import { recordApi } from '@/api/record'
import { columnApi } from '@/api/column'
import { formatLapTime } from '@/utils/format'
import { CAR_LEVEL_GROUPS, matchLevel } from '@/utils/carLevel'
import kbLogo from '@/assets/logo.png'

const loading = ref(false)
const trackList = ref([])
const activeTab = ref('')
const currentTrack = ref(null)
const columnConfig = ref({ fields: [], filters: [] })
const allRecords = ref([]) // 全量原始数据
const keyword = ref('')
const filterValues = ref({})
const levelValue = ref('') // 级别分组联动筛选
const sortBy = ref('lapTimeSeconds')
const sortOrder = ref('asc')
const guideVisible = ref(false)
const guideDialogVisible = ref(false)
const pinnedIds = ref(new Set()) // PK 对比行 ID 集合

const visibleColumns = computed(() =>
  (columnConfig.value.fields || []).filter(f => f.isVisible).sort((a, b) => a.sortOrder - b.sortOrder)
)

/** 自定义值映射：按字段 options 将原始值映射为展示文字，未命中返回原值 */
function mapFieldValue(col, val) {
  if (val === null || val === undefined || val === '') return '--'
  const hit = (col.options || []).find(o => String(o.value) === String(val))
  return hit ? hit.label : String(val)
}

/** PK 固定行（从 allRecords 中提取） */
const pinnedRecords = computed(() =>
  allRecords.value.filter(r => pinnedIds.value.has(r._id))
)

/** 是否改装筛选项标准配置（兑底，防止 DB 配置缺失或过期） */
const MOD_LEVEL_STANDARD_OPTIONS = [
  { label: '改装', value: '>0' },
  { label: '原厂', value: '<=0' },
  { label: '轻度改装', value: 1 },
  { label: '中度改装', value: 2 },
  { label: '赛化改装', value: 3 },
]

/**
 * 筛选项配置：优先使用配置中的选项，再从实际数据中补充唯一值
 */
const allFilters = computed(() => {
  const filterConfigs = columnConfig.value.filters || []
  // 特殊语义字段：只用配置中的选项，不补充实际数据
  const NO_DATA_SUPPLEMENT = new Set(['modLevel', 'carCategory', 'carSubCategory'])
  return filterConfigs.map(f => {
    // modLevel 兑底：DB 未迁移或配置缺失时使用标准 5 项
    let sourceOpts = f.options || []
    if (f.fieldKey === 'modLevel' && sourceOpts.length === 0) {
      sourceOpts = MOD_LEVEL_STANDARD_OPTIONS
    }
    // 配置中的预设选项（保留原始 label 与 value 类型）
    const configOpts = sourceOpts.map(o => ({ label: o.label, value: o.value }))
    // 特殊字段不从实际数据补充，避免语义重复项（如 0 / -1 与 "原厂" 共存）
    let options = configOpts
    if (!NO_DATA_SUPPLEMENT.has(f.fieldKey)) {
      const configValSet = new Set(configOpts.map(o => String(o.value)))
      const dataVals = [...new Set(
        allRecords.value
          .map(r => r[f.fieldKey])
          .filter(v => v != null && v !== '' && !configValSet.has(String(v)))
      )].map(v => ({ label: String(v), value: v }))
      options = [...configOpts, ...dataVals]
    }
    return { ...f, options }
  }).filter(f => f.options.length > 0 && !['carCategory', 'carSubCategory', 'isMod'].includes(f.fieldKey))
})

const hasActiveFilters = computed(() => {
  return keyword.value || levelValue.value || Object.values(filterValues.value).some(v => v)
})

/**
 * 前端过滤 + 排序（数据量小，无需服务端处理）
 */
const tableData = computed(() => {
  let data = allRecords.value

  // 关键词过滤
  if (keyword.value) {
    const kw = keyword.value.toLowerCase()
    data = data.filter(r => {
      // 搜索车型名称
      if (r.carName && r.carName.toLowerCase().includes(kw)) return true
      // 搜索驾驶员
      if (r.driver && r.driver.toLowerCase().includes(kw)) return true
      return false
    })
  }

  // 筛选过滤（数值字段兑底比较；支持 '>N' / '<=N' 范围值）
  const filters = filterValues.value
  for (const [key, val] of Object.entries(filters)) {
    if (val === '' || val === null || val === undefined) continue
    const valStr = String(val)
    let isRange = false, rangeOp = '', rangeNum = 0
    if (typeof val === 'string') {
      if (valStr.startsWith('>')) {
        const n = Number(valStr.slice(1))
        if (!Number.isNaN(n)) { isRange = true; rangeOp = '>'; rangeNum = n }
      } else if (valStr.startsWith('<=')) {
        const n = Number(valStr.slice(2))
        if (!Number.isNaN(n)) { isRange = true; rangeOp = '<='; rangeNum = n }
      }
    }
    const valNum = isRange ? NaN : Number(valStr)
    const isNumeric = !isRange && !Number.isNaN(valNum)
    data = data.filter(r => {
      const rv = r[key]
      if (rv === null || rv === undefined || rv === '') return false
      if (isRange) {
        const rvNum = typeof rv === 'number' ? rv : Number(rv)
        if (Number.isNaN(rvNum)) return false
        return rangeOp === '>' ? rvNum > rangeNum : rvNum <= rangeNum
      }
      if (isNumeric && typeof rv === 'number') return rv === valNum
      return String(rv) === valStr
    })
  }

  // 级别分组联动筛选
  if (levelValue.value) {
    data = data.filter(r => matchLevel(r, levelValue.value))
  }

  // 排序
  const field = sortBy.value
  const order = sortOrder.value === 'asc' ? 1 : -1
  data = [...data].sort((a, b) => {
    const va = a[field], vb = b[field]
    if (va == null && vb == null) return 0
    if (va == null) return 1
    if (vb == null) return -1
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * order
    return String(va).localeCompare(String(vb)) * order
  })

  return data
})

function getRowClass(row) {
  const rank = row.rank
  if (rank >= 1 && rank <= 4) return 'kb-row-top'
  return 'kb-row-normal'
}

/**
 * 行背景色：应用在 tr 上，td 透明透出
 * 优先 colorRules（支持渐变），否则用 CSS 类的默认排名色
 */
function getRowStyle(row) {
  const rules = currentTrack.value?.colorRules
  if (rules && rules.length > 0 && row.lapTimeSeconds != null) {
    for (const rule of rules) {
      if (row.lapTimeSeconds >= rule.min && row.lapTimeSeconds < rule.max && rule.color) {
        if (rule.color2) {
          return { background: `linear-gradient(230deg, ${rule.color}, ${rule.color2})` }
        }
        return { background: rule.color }
      }
    }
  }
  return {}
}

/** PK 功能：切换行的固定状态 */
function togglePin(id) {
  const s = new Set(pinnedIds.value)
  if (s.has(id)) s.delete(id)
  else s.add(id)
  pinnedIds.value = s
}

function isPinned(id) {
  return pinnedIds.value.has(id)
}

function clearPins() {
  pinnedIds.value = new Set()
}

/**
 * 字段别名映射：与后端 FIELD_ALIASES 保持一致
 */
const FIELD_ALIASES = {
  'car': 'carName', 'hp': 'horsepower', 'hp_content': 'horsepowerText',
  'speed': 'lapTimeSeconds', 'lapTime': 'lapTimeSeconds',
  'tyre': 'tire', 'Powertrain': 'powertrain',
  'limit': 'topSpeed', 'accelerate': 'acceleration0100',
  'mods': 'modLevel', 'year': 'note',
}

/** 解析 admin 配置的 key 到模型字段名 */
function getModelKey(key) {
  return FIELD_ALIASES[key] || key
}

/** 判断是否为圈速列 */
function isLapTimeCol(col) {
  return col.type === 'lapTime' || getModelKey(col.key) === 'lapTimeSeconds'
}

/** 判断是否为车型列 */
function isCarNameCol(col) {
  return getModelKey(col.key) === 'carName'
}

function getColCellClass(col) {
  if (isLapTimeCol(col)) return 'kb-cell-lap'
  if (getModelKey(col.key) === 'rank' || col.type === 'auto_rank') return 'kb-cell-rank'
  if (isCarNameCol(col)) return 'kb-cell-car'
  if (col.type === 'link' || col.key === 'link') return 'kb-cell-link'
  return ''
}

function toggleSort(col) {
  const key = getModelKey(col.key)
  if (sortBy.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = key
    sortOrder.value = 'asc'
  }
  // 纯前端排序，无需 API 请求
}

function debouncedFetch() {
  // 纯前端过滤，无需 API 请求
}

function resetFilters() {
  keyword.value = ''
  levelValue.value = ''
  const init = {}
  allFilters.value.forEach(f => { init[f.fieldKey] = '' })
  filterValues.value = init
}

function handleTabClick(id) {
  activeTab.value = id
  currentTrack.value = trackList.value.find(t => t._id === id) || null
  filterValues.value = {}
  keyword.value = ''
  levelValue.value = ''
  sortBy.value = 'lapTimeSeconds'
  sortOrder.value = 'asc'
  clearPins()
  Promise.all([fetchColumnConfig(), fetchAllRecords()])
}

async function fetchTracks() {
  try {
    const res = await trackApi.getTracks({ pageSize: 100, isActive: true })
    trackList.value = res.data.list || []
    if (trackList.value.length > 0) {
      activeTab.value = trackList.value[0]._id
      currentTrack.value = trackList.value[0]
    }
  } catch (e) { /* ignore */ }
}

async function fetchColumnConfig() {
  if (!activeTab.value) return
  try {
    const res = await columnApi.getColumnConfig(activeTab.value)
    columnConfig.value = res.data || { fields: [], filters: [] }
  } catch (e) { /* ignore */ }
}

/**
 * 加载全量记录（不分页，前端过滤/排序）
 */
async function fetchAllRecords() {
  if (!activeTab.value) return
  loading.value = true
  try {
    const res = await recordApi.getRecords({
      trackId: activeTab.value,
      page: 1,
      pageSize: 1000,
      sortBy: 'lapTimeSeconds',
      sortOrder: 'asc',
      isPublished: true
    }, { headers: { 'X-Visit-Source': 'public' } })
    allRecords.value = res.data.list || []
    // 数据加载后初始化筛选项
    const filters = columnConfig.value.filters || []
    const init = {}
    filters.forEach(f => { init[f.fieldKey] = '' })
    filterValues.value = init
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

function getCountryFlag(row) {
  if (!row.countryId) return ''
  const code = row.countryId.code || ''
  const flagMap = {
    'CN': '🇨🇳', 'DE': '🇩🇪', 'IT': '🇮🇹', 'JP': '🇯🇵', 'US': '🇺🇸',
    'KR': '🇰🇷', 'FR': '🇫🇷', 'GB': '🇬🇧', 'SE': '🇸🇪', 'CZ': '🇨🇿'
  }
  return flagMap[code.toUpperCase()] || ''
}

onMounted(async () => {
  await fetchTracks()
  if (activeTab.value) {
    await Promise.all([fetchColumnConfig(), fetchAllRecords()])
  }
})
</script>

<style scoped>
/* ===== 全局 ===== */
.kb-page {
  min-height: 100vh;
  background: #1a202c;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  color: #fff;
}

/* ===== 顶部 Header ===== */
.kb-header {
  background: linear-gradient(135deg, #1a365d 0%, #2b6cb0 50%, #2c7a7b 100%);
  padding: 24px 0;
  position: relative;
}
.kb-header-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}
.kb-brand {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}
.kb-logo {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #e91e8c;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kb-logo img {
  width: 64px;
  height: 64px;
}
.kb-logo-text {
  font-size: 10px;
  font-weight: 800;
  color: #fff;
  letter-spacing: 0.5px;
}
.kb-title {
  font-size: 28px;
  font-weight: 700;
  color: #fff;
  margin: 0;
  line-height: 1.2;
}
.kb-title-accent {
  color: #f6ad55;
}
.kb-subtitle {
  font-size: 13px;
  color: rgba(255,255,255,0.7);
  margin: 4px 0 0;
}

/* 内嵌筛选 */
.kb-filters-inline {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 8px;
}
.kb-search {
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 6px;
  background: rgba(255,255,255,0.95);
  font-size: 14px;
  color: #2d3748;
  width: 160px;
  outline: none;
}
.kb-search::placeholder { color: #a0aec0; }
.kb-search:focus { box-shadow: 0 0 0 2px #e91e8c; }
.kb-select {
  height: 36px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  background: rgba(255,255,255,0.95);
  font-size: 13px;
  color: #2d3748;
  cursor: pointer;
  outline: none;
  min-width: 80px;
}
.kb-select:focus { box-shadow: 0 0 0 2px #e91e8c; }
.kb-reset-btn {
  height: 36px;
  padding: 0 14px;
  border: 1px solid rgba(255,255,255,0.5);
  border-radius: 6px;
  background: transparent;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.kb-reset-btn:hover { background: rgba(255,255,255,0.15); }

/* ===== Tab 栏 ===== */
.kb-tab-bar {
  background: #2d3748;
  border-bottom: 1px solid #4a5568;
}
.kb-tab-bar-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  gap: 0;
}
.kb-tab {
  padding: 14px 28px;
  border: none;
  background: transparent;
  color: #a0aec0;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border-bottom: 3px solid transparent;
  white-space: nowrap;
}
.kb-tab:hover {
  color: #fff;
  background: rgba(255,255,255,0.05);
}
.kb-tab.active {
  color: #fff;
  background: #e91e8c;
  border-bottom-color: #c4176f;
}

/* ===== 主内容区 ===== */
.kb-main {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px 24px;
}

/* ===== 表格 ===== */
.kb-table-wrap {
  overflow-x: auto;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.3);
}
.kb-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  white-space: nowrap;
}

/* 表头 */
.kb-table thead tr {
  background: #4a5568;
}
.kb-table th {
  padding: 12px 14px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  color: #e2e8f0;
  letter-spacing: 0.3px;
  border-bottom: 2px solid #2d3748;
  user-select: none;
}
.kb-table th.sortable {
  cursor: pointer;
}
.kb-table th.sortable:hover {
  background: #5a6578;
}
.kb-table th.sorted {
  color: #f6ad55;
}
.sort-arrow {
  margin-left: 4px;
  font-size: 11px;
}
.sort-neutral {
  opacity: 0.4;
}

/* 表格行 - Top 4 (粉紫色) */
.kb-row-top {
  --kb-row-bg: #b76e79;
}
.kb-row-top:hover {
  filter: brightness(0.8);
}
/* 表格行 - 普通 (珊瑚红) */
.kb-row-normal {
  --kb-row-bg: #d4636a;
}
/* 偶数行微调 */
.kb-table tbody tr:nth-child(even) {
  --kb-row-bg-even: color-mix(in srgb, var(--kb-row-bg) 85%, #000 15%);
}

.kb-table td {
  padding: 10px 14px;
  color: #fff;
  background-color: var(--kb-row-bg, #d4636a);
  border: 1px solid rgba(255,255,255,1);
  font-size: 14px;
  transition: filter 0.15s;
}
/* colorRules 生效时：td 透明，让 tr 的渐变/纯色背景透出 */
.kb-table tr[style] td {
  background-color: transparent;
}
/* colorRules 生效时：圈速列整体变暗 */
.kb-table tr[style] td.kb-cell-lap {
  /* filter: brightness(0.7); */
  position: relative;
  z-index: 1;
}
.kb-table tr[style] td.kb-cell-lap::after {
  content: '';
  display: block;
  width: 100%;
  height: 100%;
  background: rgba(255,255,255,0.2);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}
.kb-table tbody tr:hover td {
  filter: brightness(1.1) !important;
}

/* 圈速列凸显：整体加深 */
.kb-cell-lap {
  font-family: 'Courier New', Consolas, monospace;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.5px;
}
/* 默认行色时圈速列加深（tr 无 inline style 时） */
.kb-table tr:not([style]) td.kb-cell-lap {
  background-color: color-mix(in srgb, var(--kb-row-bg, #d4636a) 55%, #000 45%);
}

/* PK 列 */
.col-pk {
  width: 44px;
  min-width: 44px;
  text-align: center;
  padding: 8px 4px;
}
.col-pk-cell {
  width: 44px;
  min-width: 44px;
  text-align: center;
  padding: 6px 4px;
}
.kb-pk-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1.5px solid rgba(255,255,255,0.5);
  background: rgba(255,255,255,0.1);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  line-height: 1;
}
.kb-pk-btn:hover {
  background: rgba(255,255,255,0.25);
  border-color: #fff;
}
.kb-pk-btn.active {
  background: #e91e8c;
  border-color: #e91e8c;
  color: #fff;
}
.kb-pk-btn.active:hover {
  background: #c7177a;
}
/* PK 行高亮 */
.kb-row-pinned {
  outline: 2px solid #e91e8c;
  outline-offset: -2px;
}

/* PK 对比区 */
.kb-pk-section {
  background: #2d3748;
  border-radius: 8px;
  margin-bottom: 16px;
  overflow: hidden;
}
.kb-pk-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: rgba(233,30,140,0.15);
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
.kb-pk-title {
  color: #e91e8c;
  font-weight: 700;
  font-size: 14px;
}
.kb-pk-clear {
  background: none;
  border: 1px solid rgba(233,30,140,0.5);
  color: #e91e8c;
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 4px;
  cursor: pointer;
}
.kb-pk-clear:hover {
  background: rgba(233,30,140,0.2);
}
.kb-pk-section .kb-table {
  margin: 0;
}
.kb-pk-table-wrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.kb-row-pk td {
  font-weight: 600;
}

/* 排名列 */
.kb-cell-rank {
  text-align: center;
  font-weight: 700;
  width: 60px;
}
.cell-rank {
  font-size: 15px;
}

/* 车型列 */
.kb-cell-car {
  min-width: 180px;
}
.cell-car {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.cell-flag {
  width: 20px;
  height: 14px;
  object-fit: cover;
  border-radius: 2px;
  flex-shrink: 0;
}
.cell-flag-emoji {
  font-size: 16px;
  flex-shrink: 0;
}
.cell-car-link {
  color: #fff;
  text-decoration: none;
  font-weight: 600;
}
.cell-car-link:hover {
  text-decoration: underline;
  color: #f6ad55;
}

/* 链接列 */
.kb-cell-link {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cell-link {
  color: #bee3f8;
  text-decoration: none;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200px;
}
.cell-link:hover {
  color: #fff;
  text-decoration: underline;
}

/* 国籍列 */
.cell-country {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* 图片列 */
.cell-img {
  width: 40px;
  height: 28px;
  object-fit: cover;
  border-radius: 3px;
}

/* 单位文字 */
.cell-unit {
  font-size: 11px;
  opacity: 0.7;
  margin-left: 2px;
}

.cell-laptime {
  font-family: 'Courier New', Consolas, monospace;
  font-weight: 700;
}

/* 空状态 */
.kb-empty {
  text-align: center;
  padding: 48px 20px !important;
  color: #a0aec0 !important;
  background: #2d3748 !important;
  font-size: 16px;
}


/* ===== 底部说明 ===== */
.kb-footer {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px 40px;
}
.kb-guide-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  background: #2d3748;
  border-radius: 8px 8px 0 0;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  color: #e2e8f0;
  transition: background 0.2s;
}
.kb-guide-toggle:hover {
  background: #3d4f5f;
}
.kb-guide-content {
  background: #2d3748;
  padding: 0 24px 24px;
  border-radius: 0 0 8px 8px;
}
.kb-guide-content section {
  margin-bottom: 20px;
}
.kb-guide-content h4 {
  color: #f6ad55;
  font-size: 15px;
  margin: 16px 0 8px;
}
.kb-guide-content p {
  color: #a0aec0;
  font-size: 14px;
  line-height: 1.7;
  margin: 4px 0;
}
.kb-copyright {
  text-align: center;
  padding: 20px 0 0;
  color: #4a5568;
  font-size: 13px;
}

/* ===== 移动端适配 ===== */
@media (max-width: 768px) {
  .kb-header-inner {
    flex-direction: column;
    padding: 0 12px;
  }
  .kb-title { font-size: 20px; }
  .kb-filters-inline {
    width: 100%;
    padding-top: 12px;
  }
  .kb-search { width: 100%; flex: 1; }
  .kb-select { flex: 1; min-width: 0; }
  .kb-tab-bar-inner {
    overflow-x: auto;
    padding: 0 12px;
  }
  .kb-tab { padding: 12px 16px; font-size: 13px; }
  .kb-main { padding: 12px; }
  .kb-table { font-size: 13px; }
  .kb-table th, .kb-table td { padding: 8px 10px; }
  .kb-cell-car { min-width: 140px; }
  .cell-link { max-width: 120px; }
  .kb-footer { padding: 0 12px 24px; }
}
</style>
