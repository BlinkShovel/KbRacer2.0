<template>
  <div class="page" v-loading="loading">
    <PageHeader title="圈速记录管理">
      <el-button type="primary" :icon="Plus" @click="router.push('/admin/records/new')">
        新增记录
      </el-button>
      <el-button :icon="Download" @click="handleExport" :disabled="!selectedTrack">
        导出
      </el-button>
    </PageHeader>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <el-select v-model="selectedTrack" placeholder="选择赛道" clearable style="width: 180px" @change="handleTrackChange">
        <el-option v-for="t in trackList" :key="t._id" :label="t.name" :value="t._id" />
      </el-select>
      <SearchInput v-model="keyword" placeholder="搜索车型名称..." style="width: 220px" />
      <el-select v-model="publishFilter" placeholder="发布状态" clearable style="width: 140px">
        <el-option label="全部" value="" />
        <el-option label="已发布" value="true" />
        <el-option label="草稿" value="false" />
      </el-select>
    </div>

    <!-- 记录表格 -->
    <el-table :data="records" border stripe @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="50" />
      <el-table-column prop="rank" label="排名" width="80" align="center" />
      <el-table-column prop="carName" label="车型" min-width="160" />
      <el-table-column label="国籍" width="80" align="center">
        <template #default="{ row }">
          <img v-if="row.countryId?.flagUrl" :src="row.countryId.flagUrl" class="flag-sm" :title="row.countryId?.name" />
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="圈速" width="120" align="center">
        <template #default="{ row }">
          {{ formatLapTime(row.lapTimeSeconds) }}
        </template>
      </el-table-column>
      <el-table-column label="马力" width="140" align="center">
        <template #default="{ row }">
          <span v-if="row.horsepowerText">{{ row.horsepowerText }}<span v-if="row.horsepower" class="hp-num"> ({{ row.horsepower }})</span></span>
          <span v-else>{{ row.horsepower ?? '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="trackName" label="赛道" width="120">
        <template #default="{ row }">{{ trackMap[row.trackId] || '-' }}</template>
      </el-table-column>
      <el-table-column label="发布状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.isPublished ? 'success' : 'info'" size="small">
            {{ row.isPublished ? '已发布' : '草稿' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="150" align="center">
        <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="修改时间" width="150" align="center">
        <template #default="{ row }">{{ formatDate(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="240" align="center" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="router.push(`/admin/records/${row._id}/edit`)">编辑</el-button>
          <el-button type="primary" link @click="handleTogglePublish(row)">
            {{ row.isPublished ? '取消发布' : '发布' }}
          </el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 批量操作栏 -->
    <div class="batch-bar" v-if="selectedRows.length > 0">
      <span>已选 {{ selectedRows.length }} 项</span>
      <el-button type="danger" size="small" @click="handleBatchDelete">批量删除</el-button>
      <el-button type="success" size="small" @click="handleBatchPublish">批量发布</el-button>
    </div>

    <!-- 分页 -->
    <div class="pagination-wrapper" v-if="total > 0">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @size-change="fetchRecords"
        @current-change="fetchRecords"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Plus, Download } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { recordApi } from '@/api/record'
import { trackApi } from '@/api/track'
import { formatLapTime, formatDate } from '@/utils/format'
import PageHeader from '@/components/common/PageHeader.vue'
import SearchInput from '@/components/common/SearchInput.vue'

const router = useRouter()

const loading = ref(false)
const records = ref([])
const trackList = ref([])
const selectedTrack = ref('')
const keyword = ref('')
const publishFilter = ref('')
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const selectedRows = ref([])

const trackMap = computed(() => {
  const map = {}
  trackList.value.forEach(t => { map[t._id] = t.name })
  return map
})

async function fetchTracks() {
  try {
    const res = await trackApi.getTracks({ pageSize: 100 })
    trackList.value = res.data.list || []
  } catch (e) { /* ignore */ }
}

async function fetchRecords() {
  if (!selectedTrack.value) {
    records.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const params = {
      trackId: selectedTrack.value,
      page: page.value,
      pageSize: pageSize.value
    }
    if (keyword.value) params.keyword = keyword.value
    if (publishFilter.value !== '') params.isPublished = publishFilter.value
    const res = await recordApi.getRecords(params)
    records.value = res.data.list || []
    total.value = res.data.pagination?.total || 0
  } catch (e) {
    // error handled by interceptor
  } finally {
    loading.value = false
  }
}

function handleTrackChange() {
  page.value = 1
  fetchRecords()
}

function handleSelectionChange(rows) {
  selectedRows.value = rows
}

async function handleTogglePublish(row) {
  try {
    await recordApi.updateRecord(row._id, { isPublished: !row.isPublished })
    row.isPublished = !row.isPublished
    ElMessage.success(row.isPublished ? '已发布' : '已取消发布')
  } catch (e) { /* ignore */ }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm('确定删除该记录？此操作不可撤销', '确认删除', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning'
    })
    await recordApi.deleteRecord(row._id)
    ElMessage.success('删除成功')
    fetchRecords()
  } catch (e) { /* cancelled or error */ }
}

async function handleBatchDelete() {
  try {
    await ElMessageBox.confirm(`确定删除选中的 ${selectedRows.value.length} 条记录？此操作不可撤销`, '确认批量删除', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning'
    })
    const ids = selectedRows.value.map(r => r._id)
    await recordApi.batchDelete(ids)
    ElMessage.success(`批量删除成功，共 ${ids.length} 条`)
    selectedRows.value = []
    fetchRecords()
  } catch (e) { /* cancelled or error */ }
}

async function handleBatchPublish() {
  try {
    const records = selectedRows.value.map(r => ({ _id: r._id, isPublished: true }))
    await recordApi.batchUpdate(records)
    ElMessage.success('批量发布成功')
    selectedRows.value = []
    fetchRecords()
  } catch (e) { /* ignore */ }
}

async function handleExport() {
  if (!selectedTrack.value) return
  try {
    const res = await recordApi.exportRecords(selectedTrack.value)
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selectedTrack.value}-records.json`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (e) { /* ignore */ }
}

watch([keyword, publishFilter], () => {
  page.value = 1
  fetchRecords()
})

onMounted(() => {
  fetchTracks()
})
</script>

<style scoped>
.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.batch-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 4px;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.flag-sm {
  width: 24px;
  height: 16px;
  object-fit: cover;
  border-radius: 2px;
  vertical-align: middle;
}
</style>
