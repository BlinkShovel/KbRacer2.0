<template>
  <div class="page" v-loading="loading">
    <PageHeader title="操作日志" />

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <el-select v-model="filters.userId" placeholder="操作人" clearable style="width: 140px" @change="handleFilter">
        <el-option v-for="u in userList" :key="u._id" :label="u.nickname || u.username" :value="u._id" />
      </el-select>
      <el-select v-model="filters.action" placeholder="操作类型" clearable style="width: 130px" @change="handleFilter">
        <el-option label="创建" value="create" />
        <el-option label="编辑" value="update" />
        <el-option label="删除" value="delete" />
        <el-option label="导入" value="import" />
        <el-option label="导出" value="export" />
        <el-option label="登录" value="login" />
      </el-select>
      <el-select v-model="filters.targetType" placeholder="对象类型" clearable style="width: 130px" @change="handleFilter">
        <el-option label="记录" value="lap_record" />
        <el-option label="赛道" value="track" />
        <el-option label="用户" value="user" />
        <el-option label="国籍" value="country" />
        <el-option label="配置" value="column_config" />
      </el-select>
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        style="width: 240px"
        @change="handleDateChange"
      />
    </div>

    <!-- 日志表格 -->
    <el-table :data="logList" border stripe>
      <el-table-column label="时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作人" width="120">
        <template #default="{ row }">{{ row.userId?.nickname || row.userId?.username || '系统' }}</template>
      </el-table-column>
      <el-table-column label="类型" width="80" align="center">
        <template #default="{ row }">
          <el-tag :type="actionTagType(row.action)" size="small">{{ actionText(row.action) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="对象" width="80" align="center">
        <template #default="{ row }">{{ targetText(row.targetType) }}</template>
      </el-table-column>
      <el-table-column label="详情" min-width="200">
        <template #default="{ row }">
          <span v-if="describeLog(row)">{{ describeLog(row) }}</span>
          <el-button v-if="row.detail" text type="primary" size="small" @click="viewSnapshot(row)">
            查看详情
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-bar" v-if="total > pageSize">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        @current-change="fetchLogs"
      />
    </div>

    <!-- 快照详情弹窗 -->
    <el-dialog v-model="snapshotVisible" title="操作详情" width="600px">
      <pre class="snapshot-content">{{ snapshotContent }}</pre>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { logApi } from '@/api/log'
import { userApi } from '@/api/user'
import PageHeader from '@/components/common/PageHeader.vue'

const loading = ref(false)
const logList = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const userList = ref([])
const dateRange = ref(null)
const snapshotVisible = ref(false)
const snapshotContent = ref('')

const filters = ref({
  userId: '',
  action: '',
  targetType: ''
})

function actionText(action) {
  const map = { create: '创建', update: '编辑', delete: '删除', import: '导入', export: '导出', login: '登录' }
  return map[action] || action
}

function actionTagType(action) {
  const map = { create: 'success', update: '', delete: 'danger', import: 'warning', export: 'info', login: 'info' }
  return map[action] || ''
}

function targetText(type) {
  const map = { lap_record: '记录', track: '赛道', user: '用户', country: '国籍', column_config: '配置' }
  return map[type] || type || '-'
}

function formatDateTime(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function handleFilter() {
  page.value = 1
  fetchLogs()
}

function handleDateChange(val) {
  page.value = 1
  fetchLogs()
}

function viewSnapshot(row) {
  snapshotContent.value = typeof row.detail === 'string' ? row.detail : JSON.stringify(row.detail, null, 2)
  snapshotVisible.value = true
}

// 从 detail 对象生成可读的操作摘要
function describeLog(row) {
  const d = row.detail
  if (!d) return ''
  if (d.action === 'batch_delete') return `批量删除 ${d.count} 条记录`
  if (row.action === 'import') return `导入 ${d.count} 条记录`
  if (row.action === 'export') return `导出 ${d.count} 条${d.trackName ? '（' + d.trackName + '）' : ''}`
  if (d.carName) return d.carName
  if (d.name) return d.name
  if (d.username) return d.username
  if (d.data) return d.data.carName || d.data.name || '查看详情'
  return ''
}

async function fetchLogs() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize }
    if (filters.value.userId) params.userId = filters.value.userId
    if (filters.value.action) params.action = filters.value.action
    if (filters.value.targetType) params.targetType = filters.value.targetType
    if (dateRange.value && dateRange.value[0]) {
      params.startDate = dateRange.value[0].toISOString()
      params.endDate = dateRange.value[1].toISOString()
    }
    const res = await logApi.getLogs(params)
    logList.value = res.data.list || []
    total.value = res.data.pagination?.total || 0
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

async function fetchUsers() {
  try {
    const res = await userApi.getUsers({ pageSize: 100 })
    userList.value = res.data.list || []
  } catch (e) { /* ignore */ }
}

onMounted(() => {
  fetchUsers()
  fetchLogs()
})
</script>

<style scoped>
.filter-bar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 20px;
  align-items: center;
}
.pagination-bar {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
.snapshot-content {
  background: #f5f7fa;
  padding: 16px;
  border-radius: 6px;
  max-height: 400px;
  overflow: auto;
  font-size: 13px;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
