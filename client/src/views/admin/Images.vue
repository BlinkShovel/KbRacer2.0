<template>
  <div class="page" v-loading="loading">
    <PageHeader title="图片管理">
      <el-upload
        :action="uploadUrl"
        :headers="uploadHeaders"
        :data="{ category: uploadCategory }"
        :show-file-list="false"
        :on-success="handleUploadSuccess"
        :on-error="handleUploadError"
        accept="image/*"
        multiple
      >
        <el-button type="primary" :icon="Upload">上传图片</el-button>
      </el-upload>
    </PageHeader>

    <!-- 分类筛选 -->
    <div class="filter-bar">
      <el-radio-group v-model="categoryFilter" @change="fetchImages">
        <el-radio-button value="">全部</el-radio-button>
        <el-radio-button value="track">赛道</el-radio-button>
        <el-radio-button value="car">车型</el-radio-button>
        <el-radio-button value="avatar">头像</el-radio-button>
      </el-radio-group>
      <el-select v-model="uploadCategory" style="width: 120px; margin-left: 16px" size="small">
        <el-option label="车型" value="car" />
        <el-option label="赛道" value="track" />
        <el-option label="头像" value="avatar" />
      </el-select>
      <span class="upload-hint">← 上传分类</span>
    </div>

    <!-- 画廊网格 -->
    <div class="gallery-grid" v-if="images.length > 0">
      <div v-for="img in images" :key="img.filename" class="gallery-item">
        <div class="img-wrap">
          <el-image
            :src="getImageUrl(img.url)"
            fit="cover"
            class="gallery-img"
            :preview-src-list="[getImageUrl(img.url)]"
            preview-teleported
          />
          <div class="img-overlay">
            <el-button
              type="danger"
              :icon="Delete"
              circle
              size="small"
              @click="handleDelete(img.filename)"
            />
          </div>
        </div>
        <div class="img-info">
          <div class="img-name" :title="img.filename">{{ img.filename }}</div>
          <div class="img-meta">
            <span>{{ formatFileSize(img.size) }}</span>
            <span>{{ formatDate(img.updatedAt) }}</span>
          </div>
        </div>
      </div>
    </div>
    <el-empty v-else description="暂无图片" />

    <!-- 分页 -->
    <div class="pagination-bar" v-if="total > pageSize">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
        @current-change="fetchImages"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Upload, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { uploadApi } from '@/api/upload'
import PageHeader from '@/components/common/PageHeader.vue'

const loading = ref(false)
const images = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const categoryFilter = ref('')
const uploadCategory = ref('car')

const uploadUrl = computed(() => {
  const base = import.meta.env.VITE_API_BASE || '/api'
  return `${base}/upload/image`
})
const uploadHeaders = computed(() => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
})

function getImageUrl(url) {
  if (!url) return ''
  if (url.startsWith('http')) return url
  return url
}

function formatFileSize(bytes) {
  if (!bytes) return '-'
  if (bytes < 1024) return bytes + 'B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB'
  return (bytes / 1024 / 1024).toFixed(1) + 'MB'
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

async function fetchImages() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize }
    if (categoryFilter.value) params.category = categoryFilter.value
    const res = await uploadApi.getImages(params)
    images.value = res.data.list || []
    total.value = res.data.pagination?.total || 0
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

function handleUploadSuccess() {
  ElMessage.success('上传成功')
  fetchImages()
}

function handleUploadError() {
  ElMessage.error('上传失败')
}

async function handleDelete(filename) {
  try {
    await ElMessageBox.confirm('确定要删除该图片吗？', '删除确认', { type: 'warning' })
    await uploadApi.deleteImage(filename)
    ElMessage.success('删除成功')
    fetchImages()
  } catch (e) { /* cancel or error */ }
}

onMounted(() => { fetchImages() })
</script>

<style scoped>
.filter-bar {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}
.upload-hint {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}
.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}
.gallery-item {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  transition: box-shadow 0.2s;
}
.gallery-item:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}
.img-wrap {
  position: relative;
  width: 100%;
  height: 140px;
}
.gallery-img {
  width: 100%;
  height: 100%;
}
.img-overlay {
  position: absolute;
  top: 8px;
  right: 8px;
  opacity: 0;
  transition: opacity 0.2s;
}
.gallery-item:hover .img-overlay {
  opacity: 1;
}
.img-info {
  padding: 8px 10px;
}
.img-name {
  font-size: 12px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.img-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #909399;
  margin-top: 4px;
}
.pagination-bar {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
</style>
