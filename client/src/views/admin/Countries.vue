<template>
  <div class="page" v-loading="loading">
    <PageHeader title="国籍管理">
      <el-button type="primary" :icon="Plus" @click="openDialog(null)">新增国籍</el-button>
    </PageHeader>

    <el-table :data="countries" border stripe>
      <el-table-column label="国旗" width="100" align="center">
        <template #default="{ row }">
          <img v-if="row.flagUrl" :src="row.flagUrl" class="flag-preview" />
          <span v-else class="no-flag">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="名称" min-width="120" />
      <el-table-column prop="code" label="代码" width="100" align="center" />
      <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
      <el-table-column label="操作" width="160" align="center">
        <template #default="{ row, $index }">
          <el-button type="primary" link @click="openDialog($index)">编辑</el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 新增/编辑 Dialog -->
    <el-dialog v-model="dialogVisible" :title="editIndex !== null ? '编辑国籍' : '新增国籍'" width="480px" destroy-on-close>
      <el-form :model="form" label-width="90px">
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="如 中国、日本、德国" />
        </el-form-item>
        <el-form-item label="代码">
          <el-input v-model="form.code" placeholder="如 CN、JP、DE" maxlength="3" />
        </el-form-item>
        <el-form-item label="国旗图片">
          <el-upload
            class="flag-uploader"
            :show-file-list="false"
            :before-upload="beforeUpload"
            :http-request="handleUploadFlag"
          >
            <img v-if="form.flagUrl" :src="form.flagUrl" class="flag-upload-preview" />
            <div v-else class="flag-placeholder">
              <el-icon><Plus /></el-icon>
              <span>上传国旗</span>
            </div>
          </el-upload>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sortOrder" :min="0" :step="1" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { countryApi } from '@/api/country'
import { uploadApi } from '@/api/upload'
import PageHeader from '@/components/common/PageHeader.vue'

const loading = ref(false)
const saving = ref(false)
const countries = ref([])
const dialogVisible = ref(false)
const editIndex = ref(null)

const form = reactive({
  name: '',
  code: '',
  flagUrl: '',
  sortOrder: 0
})

async function fetchCountries() {
  loading.value = true
  try {
    const res = await countryApi.getCountries({ pageSize: 200 })
    countries.value = res.data.list || res.data || []
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

function openDialog(index) {
  editIndex.value = index
  if (index !== null) {
    const item = countries.value[index]
    Object.assign(form, {
      name: item.name || '',
      code: item.code || '',
      flagUrl: item.flagUrl || '',
      sortOrder: item.sortOrder || 0
    })
  } else {
    Object.assign(form, { name: '', code: '', flagUrl: '', sortOrder: 0 })
  }
  dialogVisible.value = true
}

function beforeUpload(file) {
  const isImage = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type)
  if (!isImage) { ElMessage.error('只能上传图片格式'); return false }
  if (file.size / 1024 / 1024 > 2) { ElMessage.error('图片大小不能超过 2MB'); return false }
  return true
}

async function handleUploadFlag(options) {
  const formData = new FormData()
  formData.append('file', options.file)
  formData.append('category', 'avatar')
  try {
    const res = await uploadApi.uploadImage(formData)
    form.flagUrl = res.data.url
    ElMessage.success('上传成功')
  } catch (e) { /* ignore */ }
}

async function handleSave() {
  if (!form.name) {
    ElMessage.warning('名称不能为空')
    return
  }
  saving.value = true
  try {
    if (editIndex.value !== null) {
      const id = countries.value[editIndex.value]._id
      await countryApi.updateCountry(id, { ...form })
      ElMessage.success('更新成功')
    } else {
      await countryApi.createCountry({ ...form })
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    fetchCountries()
  } catch (e) { /* ignore */ } finally {
    saving.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除国籍「${row.name}」？`, '确认删除', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning'
    })
    await countryApi.deleteCountry(row._id)
    ElMessage.success('删除成功')
    fetchCountries()
  } catch (e) { /* cancelled or error */ }
}

onMounted(() => { fetchCountries() })
</script>

<style scoped>
.flag-preview {
  width: 36px;
  height: 24px;
  object-fit: cover;
  border-radius: 3px;
  border: 1px solid #e4e7ed;
}
.no-flag {
  color: #c0c4cc;
}
.flag-uploader :deep(.el-upload) {
  width: 80px;
  height: 56px;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
}
.flag-uploader :deep(.el-upload:hover) {
  border-color: #409eff;
}
.flag-upload-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.flag-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 12px;
  gap: 2px;
}
</style>
