<template>
  <div class="page" v-loading="loading">
    <PageHeader title="仪表盘" />

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stat-cards">
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ overview.trackCount || 0 }}</div>
          <div class="stat-label">赛道数</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ overview.recordCount || 0 }}</div>
          <div class="stat-label">记录数</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ overview.carCount || 0 }}</div>
          <div class="stat-label">车型数</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ overview.recentImports || 0 }}</div>
          <div class="stat-label">近7天新增</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 访问统计卡片 -->
    <el-row :gutter="16" class="stat-cards">
      <el-col :xs="8" :sm="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value visit-pv">{{ overview.todayPv || 0 }}</div>
          <div class="stat-label">今日访问量(PV)</div>
        </el-card>
      </el-col>
      <el-col :xs="8" :sm="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value visit-uv">{{ overview.todayUv || 0 }}</div>
          <div class="stat-label">今日访客数(UV)</div>
        </el-card>
      </el-col>
      <el-col :xs="8" :sm="8">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value visit-total">{{ overview.totalPv || 0 }}</div>
          <div class="stat-label">累计访问量</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <!-- 最近操作 -->
      <el-col :xs="24" :sm="14">
        <el-card class="section-card">
          <template #header><span>最近操作</span></template>
          <div v-if="logs.length === 0" class="empty-text">暂无操作记录</div>
          <div v-for="log in logs" :key="log._id" class="log-item">
            <span class="log-user">{{ log.userId?.nickname || log.userId?.username || '未知' }}</span>
            <span class="log-action">{{ actionText(log.action) }}</span>
            <span class="log-target">{{ log.targetType }}</span>
            <span class="log-time">{{ formatRelativeTime(log.createdAt) }}</span>
          </div>
        </el-card>
      </el-col>

      <!-- 快捷操作 -->
      <el-col :xs="24" :sm="10">
        <el-card class="section-card">
          <template #header><span>快捷操作</span></template>
          <div class="quick-actions">
            <el-button type="primary" @click="router.push('/admin/records/new')">+ 新增记录</el-button>
            <el-button @click="router.push('/admin/tracks/new')">+ 新增赛道</el-button>
            <el-button @click="router.push('/admin/import')">数据导入</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { statsApi } from '@/api/stats'
import { logApi } from '@/api/log'
import PageHeader from '@/components/common/PageHeader.vue'

const router = useRouter()
const loading = ref(false)
const overview = ref({})
const logs = ref([])

function actionText(action) {
  const map = { create: '创建了', update: '编辑了', delete: '删除了', import: '导入了', export: '导出了', login: '登录了' }
  return map[action] || action
}

function formatRelativeTime(dateStr) {
  if (!dateStr) return ''
  const now = Date.now()
  const diff = now - new Date(dateStr).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return '刚刚'
  if (min < 60) return `${min}分钟前`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours}小时前`
  const days = Math.floor(hours / 24)
  return `${days}天前`
}

async function fetchData() {
  loading.value = true
  try {
    const [statsRes, logsRes] = await Promise.all([
      statsApi.getOverview(),
      logApi.getLogs({ pageSize: 5 })
    ])
    overview.value = statsRes.data || {}
    logs.value = logsRes.data.list || []
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

onMounted(() => { fetchData() })
</script>

<style scoped>
.stat-cards { margin-bottom: 20px; }
.stat-card {
  text-align: center;
  padding: 10px 0;
}
.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #409eff;
}
.visit-pv { color: #67c23a; }
.visit-uv { color: #e6a23c; }
.visit-total { color: #b37feb; }
.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}
.section-card { margin-bottom: 16px; }
.log-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
  font-size: 13px;
}
.log-item:last-child { border-bottom: none; }
.log-user { font-weight: 500; color: #303133; }
.log-action { color: #606266; }
.log-target { color: #909399; }
.log-time { margin-left: auto; color: #c0c4cc; font-size: 12px; }
.empty-text { color: #909399; text-align: center; padding: 20px; }
.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.quick-actions .el-button { width: 100%; }
</style>
