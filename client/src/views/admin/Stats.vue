<template>
  <div class="page" v-loading="loading">
    <PageHeader title="数据统计" />

    <!-- 访问趋势（与赛道无关） -->
    <el-card class="chart-card visit-card">
      <template #header>
        <div class="visit-header">
          <span>近30天访问趋势</span>
          <span class="visit-summary" v-if="visitSummary">
            首页 {{ visitSummary.totalHomePv }} · 车型详情 {{ visitSummary.totalCarDetailPv }} · 合计 PV {{ visitSummary.totalPv }}
          </span>
        </div>
      </template>
      <div class="chart-wrap chart-wrap-lg">
        <Line v-if="visitTrendData" :data="visitTrendData" :options="lineOptions" />
        <div v-else class="empty-chart">暂无访问数据</div>
      </div>
    </el-card>

    <!-- 赛道筛选 -->
    <div class="filter-bar">
      <el-select v-model="selectedTrack" placeholder="全部赛道" clearable style="width: 200px" @change="fetchData">
        <el-option v-for="t in trackList" :key="t._id" :label="t.name" :value="t._id" />
      </el-select>
    </div>

    <!-- 图表面板 -->
    <el-row :gutter="16">
      <el-col :xs="24" :sm="12">
        <el-card class="chart-card">
          <template #header><span>圈速分布</span></template>
          <div class="chart-wrap">
            <Bar v-if="lapTimeData" :data="lapTimeData" :options="barOptions" />
            <div v-else class="empty-chart">暂无数据</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12">
        <el-card class="chart-card">
          <template #header><span>马力分布</span></template>
          <div class="chart-wrap">
            <Bar v-if="horsepowerData" :data="horsepowerData" :options="barOptions" />
            <div v-else class="empty-chart">暂无数据</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12">
        <el-card class="chart-card">
          <template #header><span>Top 10 排行</span></template>
          <div class="chart-wrap">
            <Bar v-if="rankingData" :data="rankingData" :options="horizontalBarOptions" />
            <div v-else class="empty-chart">暂无数据</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12">
        <el-card class="chart-card">
          <template #header><span>动力类型分布</span></template>
          <div class="chart-wrap">
            <Doughnut v-if="fuelTypeData" :data="fuelTypeData" :options="pieOptions" />
            <div v-else class="empty-chart">暂无数据</div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Bar, Doughnut, Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { statsApi } from '@/api/stats'
import { trackApi } from '@/api/track'
import PageHeader from '@/components/common/PageHeader.vue'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Title, Tooltip, Legend)

const loading = ref(false)
const trackList = ref([])
const selectedTrack = ref('')
const lapTimeData = ref(null)
const horsepowerData = ref(null)
const rankingData = ref(null)
const fuelTypeData = ref(null)
const visitTrendData = ref(null)
const visitSummary = ref(null)

const barOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } }
}
const horizontalBarOptions = {
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: 'y',
  plugins: { legend: { display: false } }
}
const pieOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' } }
}
const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { position: 'bottom' } },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
}

const chartColors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#b37feb', '#36cfc9', '#ff85c0']

function buildLapTimeChart(dist) {
  if (!dist || dist.length === 0) { lapTimeData.value = null; return }
  lapTimeData.value = {
    labels: dist.map(d => d._id === '200+' ? '200+s' : `${d._id}s`),
    datasets: [{
      data: dist.map(d => d.count),
      backgroundColor: '#409eff'
    }]
  }
}

function buildHorsepowerChart(dist) {
  if (!dist || dist.length === 0) { horsepowerData.value = null; return }
  horsepowerData.value = {
    labels: dist.map(d => d._id === '1000+' ? '1000+Ps' : `${d._id}Ps`),
    datasets: [{
      data: dist.map(d => d.count),
      backgroundColor: '#67c23a'
    }]
  }
}

function buildRankingChart(records) {
  if (!records || records.length === 0) { rankingData.value = null; return }
  rankingData.value = {
    labels: records.map(r => r.carName),
    datasets: [{
      data: records.map(r => r.lapTimeSeconds),
      backgroundColor: chartColors.slice(0, records.length)
    }]
  }
}

function buildFuelTypeChart(dist) {
  if (!dist || dist.length === 0) { fuelTypeData.value = null; return }
  const filtered = dist.filter(d => d._id)
  if (filtered.length === 0) { fuelTypeData.value = null; return }
  fuelTypeData.value = {
    labels: filtered.map(d => d._id || '未知'),
    datasets: [{
      data: filtered.map(d => d.count),
      backgroundColor: chartColors.slice(0, filtered.length)
    }]
  }
}

function buildVisitChart(trend) {
  if (!trend || trend.length === 0) { visitTrendData.value = null; return }
  // 标签只显示 MM-DD
  const labels = trend.map(d => d.date.slice(5))
  visitTrendData.value = {
    labels,
    datasets: [
      {
        label: '访问量(PV)',
        data: trend.map(d => d.pv),
        borderColor: '#67c23a',
        backgroundColor: 'rgba(103,194,58,0.15)',
        tension: 0.3,
        fill: true
      },
      {
        label: '访客数(UV)',
        data: trend.map(d => d.uv),
        borderColor: '#e6a23c',
        backgroundColor: 'rgba(230,162,60,0.15)',
        tension: 0.3,
        fill: true
      }
    ]
  }
}

async function fetchVisitTrend() {
  try {
    const res = await statsApi.getVisitTrend({ days: 30 })
    buildVisitChart(res.data.trend)
    visitSummary.value = res.data.summary || null
  } catch (e) { /* ignore */ }
}

async function fetchData() {
  loading.value = true
  try {
    const params = {}
    if (selectedTrack.value) params.trackId = selectedTrack.value

    const [distRes, rankRes] = await Promise.all([
      statsApi.getDistribution(params),
      selectedTrack.value
        ? statsApi.getRanking(selectedTrack.value, { top: 10 })
        : Promise.resolve(null)
    ])

    const dist = distRes.data
    buildLapTimeChart(dist.lapTimeDistribution)
    buildHorsepowerChart(dist.horsepowerDistribution)
    buildFuelTypeChart(dist.fuelTypeDistribution)

    if (rankRes && rankRes.data) {
      buildRankingChart(rankRes.data.records)
    } else {
      rankingData.value = null
    }
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

async function fetchTracks() {
  try {
    const res = await trackApi.getTracks({ pageSize: 100 })
    trackList.value = res.data.list || []
  } catch (e) { /* ignore */ }
}

onMounted(async () => {
  await fetchTracks()
  fetchData()
  fetchVisitTrend()
})
</script>

<style scoped>
.filter-bar {
  margin-bottom: 20px;
}
.chart-card {
  margin-bottom: 16px;
}
.chart-wrap {
  height: 280px;
  position: relative;
}
.chart-wrap-lg {
  height: 320px;
}
.visit-card {
  margin-bottom: 20px;
}
.visit-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.visit-summary {
  font-size: 12px;
  color: #909399;
  font-weight: 400;
}
.empty-chart {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
  font-size: 14px;
}
</style>
