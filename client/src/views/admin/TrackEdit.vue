<template>
  <div class="page" v-loading="loading">
    <PageHeader :title="isEdit ? '编辑赛道' : '新增赛道'">
      <el-button @click="router.push('/admin/tracks')">返回</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </PageHeader>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      style="max-width: 600px"
    >
      <el-form-item label="赛道名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入赛道名称" />
      </el-form-item>

      <el-form-item label="URL 标识 (slug)" prop="slug">
        <el-input v-model="form.slug" placeholder="英文+数字，用于URL" />
        <div class="form-tip">英文+数字，用于URL</div>
      </el-form-item>

      <el-form-item label="地点" prop="location">
        <el-input v-model="form.location" placeholder="请输入赛道地点" />
      </el-form-item>

      <el-form-item label="赛道长度（米）" prop="length">
        <el-input-number v-model="form.length" :min="0" :step="100" placeholder="单位：米" style="width: 100%" />
      </el-form-item>

      <el-form-item label="描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="4" placeholder="请输入赛道描述" />
      </el-form-item>

      <el-form-item label="封面图" prop="coverImage">
        <div class="cover-upload">
          <el-upload
            class="cover-uploader"
            :show-file-list="false"
            :before-upload="beforeUpload"
            :http-request="handleUploadImage"
          >
            <img v-if="form.coverImage" :src="form.coverImage" class="cover-preview" />
            <div v-else class="cover-placeholder">
              <el-icon><Plus /></el-icon>
              <span>点击上传</span>
            </div>
          </el-upload>
        </div>
      </el-form-item>

      <el-form-item label="排序权重" prop="sortOrder">
        <el-input-number v-model="form.sortOrder" :min="0" style="width: 100%" />
      </el-form-item>

      <el-form-item label="是否启用" prop="isActive">
        <el-switch v-model="form.isActive" />
      </el-form-item>

      <!-- 圈速行背景色规则 -->
      <el-form-item label="圈速行背景色规则">
        <div class="color-rules">
          <div v-for="(rule, i) in form.colorRules" :key="i" class="color-rule-row">
            <el-input-number v-model="rule.min" :precision="2" :step="1" placeholder="最小秒数" controls-position="right" style="width: 130px" />
            <span class="rule-sep">~</span>
            <el-input-number v-model="rule.max" :precision="2" :step="1" placeholder="最大秒数" controls-position="right" style="width: 130px" />
            <span class="rule-sep">秒</span>
            <el-color-picker v-model="rule.color" size="small" />
            <span class="rule-sep">→</span>
            <el-color-picker v-model="rule.color2" size="small" />
            <span class="color-preview" :style="getPreviewStyle(rule)">{{ getPreviewText(rule) }}</span>
            <el-button type="danger" link @click="form.colorRules.splice(i, 1)">删除</el-button>
          </div>
          <el-button type="primary" link @click="addColorRule">+ 添加色段</el-button>
          <div class="form-tip">设置不同圈速区间的行背景颜色。可设置第二颜色实现渐变效果（linear-gradient 230°），留空则为纯色。</div>
        </div>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { trackApi } from '@/api/track'
import { uploadApi } from '@/api/upload'
import PageHeader from '@/components/common/PageHeader.vue'

const router = useRouter()
const route = useRoute()

const isEdit = computed(() => !!route.params.id)
const loading = ref(false)
const saving = ref(false)
const formRef = ref(null)

const form = reactive({
  name: '',
  slug: '',
  location: '',
  length: null,
  description: '',
  coverImage: '',
  sortOrder: 0,
  isActive: true,
  colorRules: []
})

function addColorRule() {
  form.colorRules.push({ min: 0, max: 60, color: '#e6f7ff', color2: '' })
}

function getPreviewStyle(rule) {
  if (rule.color2) {
    return { background: `linear-gradient(230deg, ${rule.color}, ${rule.color2})` }
  }
  return { background: rule.color }
}

function getPreviewText(rule) {
  if (rule.color2) return `${rule.color} → ${rule.color2}`
  return rule.color || ''
}

const rules = {
  name: [{ required: true, message: '赛道名称不能为空', trigger: 'blur' }],
  slug: [{ required: true, message: 'URL标识不能为空', trigger: 'blur' }]
}

function beforeUpload(file) {
  const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  if (!isImage) {
    ElMessage.error('只能上传 JPG/PNG/WebP 格式图片')
    return false
  }
  const isLt5M = file.size / 1024 / 1024 < 5
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB')
    return false
  }
  return true
}

async function handleUploadImage(options) {
  const formData = new FormData()
  formData.append('file', options.file)
  formData.append('category', 'track')
  try {
    const res = await uploadApi.uploadImage(formData)
    form.coverImage = res.data.url
    ElMessage.success('上传成功')
  } catch (e) {
    // error handled by interceptor
  }
}

async function handleSave() {
  try {
    await formRef.value.validate()
  } catch (e) {
    return
  }

  saving.value = true
  try {
    if (isEdit.value) {
      await trackApi.updateTrack(route.params.id, form)
    } else {
      await trackApi.createTrack(form)
    }
    ElMessage.success('保存成功')
    router.push('/admin/tracks')
  } catch (e) {
    // error handled by interceptor
  } finally {
    saving.value = false
  }
}

async function fetchTrack() {
  if (!isEdit.value) return
  loading.value = true
  try {
    const res = await trackApi.getTrack(route.params.id)
    const data = res.data
    Object.keys(form).forEach(key => {
      if (data[key] !== undefined) {
        form[key] = data[key]
      }
    })
  } catch (e) {
    // error handled by interceptor
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchTrack()
})
</script>

<style scoped>
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.cover-upload {
  width: 200px;
}

.cover-uploader {
  width: 200px;
  height: 150px;
}

.cover-uploader :deep(.el-upload) {
  width: 200px;
  height: 150px;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.3s;
}

.cover-uploader :deep(.el-upload:hover) {
  border-color: #409eff;
}

.cover-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  gap: 8px;
}

.cover-placeholder .el-icon {
  font-size: 28px;
}

.color-rules {
  width: 100%;
}

.color-rule-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.rule-sep {
  color: #909399;
  font-size: 14px;
}

.color-preview {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: #333;
  border: 1px solid #dcdfe6;
  min-width: 60px;
  text-align: center;
}
</style>
