<template>
  <div class="page" v-loading="loading">
    <PageHeader title="账号管理">
      <el-button type="primary" :icon="Plus" @click="router.push('/admin/users/new')">
        新增账号
      </el-button>
    </PageHeader>

    <!-- 用户列表 -->
    <el-table :data="users" border stripe>
      <el-table-column prop="username" label="用户名" min-width="120" />
      <el-table-column prop="nickname" label="昵称" min-width="120">
        <template #default="{ row }">
          {{ row.nickname || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-switch
            v-model="row.isActive"
            @change="handleToggleStatus(row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="最后登录时间" width="180" align="center">
        <template #default="{ row }">
          {{ row.lastLoginAt ? formatDate(row.lastLoginAt) : '-' }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="router.push(`/admin/users/${row._id}/edit`)">
            编辑
          </el-button>
          <el-button type="danger" link @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { userApi } from '@/api/user'
import PageHeader from '@/components/common/PageHeader.vue'

const router = useRouter()

const loading = ref(false)
const users = ref([])

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

async function fetchUsers() {
  loading.value = true
  try {
    const res = await userApi.getUsers()
    users.value = res.data.list || res.data
  } catch (e) {
    // error handled by interceptor
  } finally {
    loading.value = false
  }
}

async function handleToggleStatus(row) {
  try {
    await userApi.updateUser(row._id, { isActive: row.isActive })
    ElMessage.success(row.isActive ? '已启用' : '已禁用')
  } catch (e) {
    row.isActive = !row.isActive
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm('确定删除该账号？此操作不可撤销', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await userApi.deleteUser(row._id)
    ElMessage.success('删除成功')
    fetchUsers()
  } catch (e) {
    // cancelled or error
  }
}

onMounted(() => {
  fetchUsers()
})
</script>

<style scoped>
.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
