<template>
  <div class="page" v-loading="loading">
    <PageHeader title="赛道管理">
      <el-button type="primary" :icon="Plus" @click="router.push('/admin/tracks/new')">
        新增赛道
      </el-button>
    </PageHeader>

    <!-- 搜索和筛选 -->
    <div class="filter-bar">
      <SearchInput v-model="keyword" placeholder="搜索赛道名称..." style="width: 240px" />
      <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width: 140px">
        <el-option label="全部" value="" />
        <el-option label="启用" value="true" />
        <el-option label="禁用" value="false" />
      </el-select>
    </div>

    <!-- 赛道列表 -->
    <el-table :data="tracks" border stripe>
      <el-table-column prop="name" label="名称" min-width="140" />
      <el-table-column prop="slug" label="Slug" min-width="120" />
      <el-table-column prop="location" label="地点" min-width="140" />
      <el-table-column prop="length" label="赛道长度" width="120" align="center">
        <template #default="{ row }">
          {{ row.length ? `${row.length}m` : '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="sortOrder" label="排序权重" width="100" align="center" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-switch
            v-model="row.isActive"
            @change="handleToggleStatus(row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="router.push(`/admin/tracks/${row._id}/edit`)">
            编辑
          </el-button>
          <el-button type="primary" link @click="router.push(`/admin/tracks/${row._id}/columns`)">
            表头配置
          </el-button>
          <el-button type="danger" link @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-wrapper" v-if="total > 0">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @size-change="fetchTracks"
        @current-change="fetchTracks"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { trackApi } from '@/api/track'
import PageHeader from '@/components/common/PageHeader.vue'
import SearchInput from '@/components/common/SearchInput.vue'

const router = useRouter()

const loading = ref(false)
const tracks = ref([])
const keyword = ref('')
const statusFilter = ref('')
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

async function fetchTracks() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value
    }
    if (keyword.value) params.keyword = keyword.value
    if (statusFilter.value !== '') params.isActive = statusFilter.value
    const res = await trackApi.getTracks(params)
    tracks.value = res.data.list
    total.value = res.data.pagination.total
  } catch (e) {
    // error handled by interceptor
  } finally {
    loading.value = false
  }
}

async function handleToggleStatus(row) {
  try {
    await trackApi.updateTrack(row._id, { isActive: row.isActive })
    ElMessage.success(row.isActive ? '已启用' : '已禁用')
  } catch (e) {
    row.isActive = !row.isActive
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm('确定删除该赛道？此操作不可撤销', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await trackApi.deleteTrack(row._id)
    ElMessage.success('删除成功')
    fetchTracks()
  } catch (e) {
    // cancelled or error
  }
}

watch([keyword, statusFilter], () => {
  page.value = 1
  fetchTracks()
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

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
