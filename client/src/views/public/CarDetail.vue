<template>
  <div class="kb-page">
    <!-- 顶部导航栏 -->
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
        <button class="kb-back-btn" @click="router.back()">← 返回</button>
      </div>
    </header>

    <main class="kb-main" v-loading="loading">
      <!-- 车型基本信息 -->
      <div class="car-header" v-if="record">
        <div class="car-image-wrap" v-if="record.carImage">
          <img :src="record.carImage" class="car-image" />
        </div>
        <div class="car-info">
          <h1 class="car-name">{{ record.carName }}</h1>
          <div class="car-tags">
            <span v-if="record.carCategory" class="car-tag">{{ record.carCategory }}</span>
            <span v-if="record.origin" class="car-tag">{{ record.origin }}</span>
            <span v-if="record.fuelType" class="car-tag">{{ record.fuelType }}</span>
            <span v-if="record.modLevel !== null && record.modLevel !== undefined" class="car-tag">{{ record.modLevel <= 0 ? '原厂' : '改装' }}</span>
          </div>
          <div class="car-meta">
            <span v-if="record.horsepowerText || record.horsepower">马力: {{ record.horsepowerText || record.horsepower }}Ps</span>
            <span v-if="record.price">售价: {{ record.price }}万</span>
          </div>
        </div>
      </div>

      <!-- 跨赛道圈速对比 -->
      <div class="compare-section">
        <h3 class="compare-title">跨赛道圈速记录</h3>
        <div class="compare-table-wrap">
          <table class="kb-table">
            <thead>
              <tr>
                <th>赛道</th>
                <th>圈速</th>
                <th>排名</th>
                <th>马力(Ps)</th>
                <th>改装程度</th>
                <th>气温(℃)</th>
                <th>链接</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="crossTrackRecords.length === 0">
                <td colspan="7" class="kb-empty">暂无其他赛道记录</td>
              </tr>
              <tr v-for="(row, i) in crossTrackRecords" :key="i" :class="i < 4 ? 'kb-row-top' : 'kb-row-normal'">
                <td><a href="javascript:void(0)" class="track-link" @click="router.push(`/?track=${row.trackId}`)">{{ row.trackName }}</a></td>
                <td class="kb-cell-lap">{{ formatLapTime(row.lapTimeSeconds) }}</td>
                <td class="kb-cell-rank">{{ row.rank }}</td>
                <td>{{ row.horsepower ?? '--' }}</td>
                <td>{{ row.modLevel ?? '--' }}</td>
                <td>{{ row.temperature ?? '--' }}</td>
                <td>
                  <a v-if="row.link" :href="row.link" target="_blank" rel="noopener" class="cell-link">{{ row.linkTitle || '查看' }}</a>
                  <span v-else>--</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>

    <footer class="kb-footer">
      <div class="kb-copyright">键盘车神教圈速榜 © 2026</div>
      <div class="kb-copyright">京ICP备2026041853号-1</div>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { recordApi } from '@/api/record'
import { trackApi } from '@/api/track'
import { formatLapTime } from '@/utils/format'
import kbLogo from '@/assets/logo.png'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const record = ref(null)
const crossTrackRecords = ref([])

async function fetchData() {
  loading.value = true
  try {
    const res = await recordApi.getRecord(route.params.recordId, { headers: { 'X-Visit-Source': 'public' } })
    record.value = res.data

    const tracksRes = await trackApi.getTracks({ pageSize: 100, isActive: true })
    const tracks = tracksRes.data.list || []
    const trackMap = {}
    tracks.forEach(t => { trackMap[t._id] = t.name })

    // 并发请求所有赛道的记录（避免 N+1 串行）
    const results = await Promise.all(tracks.map(async (track) => {
      try {
        const rRes = await recordApi.getRecords({
          trackId: track._id,
          pageSize: 1000,
          isPublished: true
        })
        const list = rRes.data.list || []
        return list
          .filter(r => r.carName === record.value.carName)
          .map(r => ({ ...r, trackName: trackMap[r.trackId] || '未知赛道' }))
      } catch (e) {
        return []
      }
    }))
    crossTrackRecords.value = results.flat()
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

onMounted(() => { fetchData() })
</script>

<style scoped>
.kb-page {
  min-height: 100vh;
  background: #1a202c;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  color: #fff;
}

.kb-header {
  background: linear-gradient(135deg, #1a365d 0%, #2b6cb0 50%, #2c7a7b 100%);
  padding: 24px 0;
}
.kb-header-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.kb-brand { display: flex; align-items: center; gap: 16px; }
.kb-logo {
  width: 64px; height: 64px; border-radius: 50%;
  background: #e91e8c;
  display: flex; align-items: center; justify-content: center;
}
.kb-logo img {
  width: 64px;
  height: 64px;
}
.kb-logo-text { font-size: 10px; font-weight: 800; color: #fff; }
.kb-title { font-size: 28px; font-weight: 700; color: #fff; margin: 0; }
.kb-title-accent { color: #f6ad55; }
.kb-subtitle { font-size: 13px; color: rgba(255,255,255,0.7); margin: 4px 0 0; }
.kb-back-btn {
  padding: 10px 20px;
  border: 1px solid rgba(255,255,255,0.5);
  border-radius: 6px;
  background: transparent;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}
.kb-back-btn:hover { background: rgba(255,255,255,0.15); }

.kb-main {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px;
}

/* 车型头部 */
.car-header {
  display: flex;
  gap: 24px;
  background: #2d3748;
  padding: 24px;
  border-radius: 10px;
  margin-bottom: 24px;
  align-items: center;
}
.car-image-wrap { flex-shrink: 0; }
.car-image { width: 140px; height: 95px; border-radius: 8px; object-fit: cover; }
.car-info { flex: 1; }
.car-name {
  font-size: 24px; font-weight: 700; margin: 0 0 10px; color: #fff;
}
.car-tags { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.car-tag {
  padding: 3px 12px;
  background: rgba(233, 30, 140, 0.25);
  border: 1px solid rgba(233, 30, 140, 0.4);
  border-radius: 4px;
  font-size: 13px;
  color: #f8b4d9;
}
.car-meta {
  font-size: 14px;
  color: #a0aec0;
  display: flex;
  gap: 20px;
}

/* 对比区域 */
.compare-section { margin-bottom: 24px; }
.compare-title {
  font-size: 18px;
  font-weight: 600;
  color: #e2e8f0;
  margin: 0 0 16px;
}
.compare-table-wrap {
  overflow-x: auto;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.3);
}

/* 表格样式（复用 TrackDetail 的表格系统） */
.kb-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  white-space: nowrap;
}
.kb-table thead tr { background: #4a5568; }
.kb-table th {
  padding: 12px 14px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  color: #e2e8f0;
  border-bottom: 2px solid #2d3748;
}
.kb-row-top { --kb-row-bg: #b76e79; }
.kb-row-normal { --kb-row-bg: #d4636a; }
.kb-table td {
  padding: 10px 14px;
  color: #fff;
  background-color: var(--kb-row-bg, #d4636a);
  border-bottom: 1px solid rgba(0,0,0,0.15);
}
.kb-table tbody tr:hover td { filter: brightness(1.1); }
.kb-cell-lap {
  background-color: color-mix(in srgb, var(--kb-row-bg, #d4636a) 70%, #000 30%) !important;
  font-family: 'Courier New', Consolas, monospace;
  font-weight: 700;
}
.kb-cell-rank { text-align: center; font-weight: 700; }
.track-link { color: #bee3f8; text-decoration: none; }
.track-link:hover { text-decoration: underline; color: #fff; }
.cell-link { color: #bee3f8; text-decoration: none; }
.cell-link:hover { text-decoration: underline; color: #fff; }
.kb-empty {
  text-align: center; padding: 40px 20px !important;
  color: #a0aec0 !important; background: #2d3748 !important;
}

.kb-footer {
  text-align: center; padding: 20px; color: #4a5568; font-size: 13px;
}

@media (max-width: 768px) {
  .kb-header-inner { flex-direction: column; gap: 12px; padding: 0 12px; }
  .kb-title { font-size: 20px; }
  .car-header { flex-direction: column; align-items: flex-start; }
  .car-image { width: 100%; height: auto; max-height: 180px; }
  .kb-main { padding: 12px; }
}
</style>
