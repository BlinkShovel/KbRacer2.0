<template>
  <div class="page" v-loading="loading">
    <PageHeader :title="isEdit ? '编辑账号' : '新增账号'">
      <el-button @click="router.push('/admin/users')">返回</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </PageHeader>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      style="max-width: 500px"
    >
      <el-form-item label="用户名" prop="username">
        <el-input
          v-model="form.username"
          placeholder="请输入用户名"
          :disabled="isEdit"
        />
      </el-form-item>

      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          :placeholder="isEdit ? '留空则不修改密码' : '请输入密码'"
        />
      </el-form-item>

      <el-form-item label="昵称" prop="nickname">
        <el-input v-model="form.nickname" placeholder="请输入昵称" />
      </el-form-item>

      <el-form-item label="头像" prop="avatar">
        <div class="avatar-upload">
          <el-upload
            class="avatar-uploader"
            :show-file-list="false"
            :before-upload="beforeUpload"
            :http-request="handleUploadAvatar"
          >
            <img v-if="form.avatar" :src="form.avatar" class="avatar-preview" />
            <div v-else class="avatar-placeholder">
              <el-icon><Plus /></el-icon>
              <span>上传头像</span>
            </div>
          </el-upload>
        </div>
      </el-form-item>

      <el-form-item label="是否启用" prop="isActive">
        <el-switch v-model="form.isActive" />
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { userApi } from '@/api/user'
import { uploadApi } from '@/api/upload'
import PageHeader from '@/components/common/PageHeader.vue'

const router = useRouter()
const route = useRoute()

const isEdit = computed(() => !!route.params.id)
const loading = ref(false)
const saving = ref(false)
const formRef = ref(null)

const form = reactive({
  username: '',
  password: '',
  nickname: '',
  avatar: '',
  isActive: true
})

const passwordRequired = { required: true, message: '密码不能为空', trigger: 'blur' }

const rules = computed(() => ({
  username: [{ required: true, message: '用户名不能为空', trigger: 'blur' }],
  password: isEdit.value ? [] : [passwordRequired]
}))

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

async function handleUploadAvatar(options) {
  const formData = new FormData()
  formData.append('file', options.file)
  formData.append('category', 'avatar')
  try {
    const res = await uploadApi.uploadImage(formData)
    form.avatar = res.data.url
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
    const submitData = { ...form }
    // 编辑模式下如果密码为空，不提交密码字段
    if (isEdit.value && !submitData.password) {
      delete submitData.password
    }
    // 不提交 username 在编辑模式（不可修改）
    if (isEdit.value) {
      delete submitData.username
    }

    if (isEdit.value) {
      await userApi.updateUser(route.params.id, submitData)
    } else {
      await userApi.createUser(submitData)
    }
    ElMessage.success('保存成功')
    router.push('/admin/users')
  } catch (e) {
    // error handled by interceptor
  } finally {
    saving.value = false
  }
}

async function fetchUser() {
  if (!isEdit.value) return
  loading.value = true
  try {
    const res = await userApi.getUsers()
    const userList = res.data.list || res.data
    const user = userList.find(u => u._id === route.params.id)
    if (user) {
      form.username = user.username || ''
      form.nickname = user.nickname || ''
      form.avatar = user.avatar || ''
      form.isActive = user.isActive !== undefined ? user.isActive : true
    }
  } catch (e) {
    // error handled by interceptor
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchUser()
})
</script>

<style scoped>
.avatar-upload {
  width: 120px;
}

.avatar-uploader {
  width: 120px;
  height: 120px;
}

.avatar-uploader :deep(.el-upload) {
  width: 120px;
  height: 120px;
  border: 1px dashed #dcdfe6;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.3s;
}

.avatar-uploader :deep(.el-upload:hover) {
  border-color: #409eff;
}

.avatar-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  gap: 4px;
  font-size: 12px;
}

.avatar-placeholder .el-icon {
  font-size: 24px;
}
</style>
