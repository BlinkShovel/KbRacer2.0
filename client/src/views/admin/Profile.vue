<template>
  <div class="page" v-loading="loading">
    <PageHeader title="个人设置" />

    <!-- 基本信息 -->
    <el-card class="section-card">
      <template #header>
        <span class="section-title">基本信息</span>
      </template>
      <el-form
        ref="profileFormRef"
        :model="profileForm"
        label-position="top"
        style="max-width: 400px"
      >
        <el-form-item label="头像">
          <div class="avatar-upload">
            <el-upload
              class="avatar-uploader"
              :show-file-list="false"
              :before-upload="beforeUpload"
              :http-request="handleUploadAvatar"
            >
              <img v-if="profileForm.avatar" :src="profileForm.avatar" class="avatar-preview" />
              <div v-else class="avatar-placeholder">
                <el-icon><Plus /></el-icon>
                <span>上传头像</span>
              </div>
            </el-upload>
          </div>
        </el-form-item>

        <el-form-item label="昵称">
          <el-input v-model="profileForm.nickname" placeholder="请输入昵称" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="savingProfile" @click="handleSaveProfile">
            保存基本信息
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 修改密码 -->
    <el-card class="section-card">
      <template #header>
        <span class="section-title">修改密码</span>
      </template>
      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-position="top"
        style="max-width: 400px"
      >
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input v-model="passwordForm.oldPassword" type="password" show-password placeholder="请输入旧密码" />
        </el-form-item>

        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="passwordForm.newPassword" type="password" show-password placeholder="请输入新密码" />
        </el-form-item>

        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input v-model="passwordForm.confirmPassword" type="password" show-password placeholder="请再次输入新密码" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="savingPassword" @click="handleChangePassword">
            修改密码
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { authApi } from '@/api/auth'
import { userApi } from '@/api/user'
import { uploadApi } from '@/api/upload'
import { useUserStore } from '@/stores/user'
import PageHeader from '@/components/common/PageHeader.vue'

const userStore = useUserStore()

const loading = ref(false)
const savingProfile = ref(false)
const savingPassword = ref(false)
const profileFormRef = ref(null)
const passwordFormRef = ref(null)

const profileForm = reactive({
  nickname: '',
  avatar: ''
})

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [{ required: true, message: '旧密码不能为空', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '新密码不能为空', trigger: 'blur' },
    { min: 6, message: '密码长度不少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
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

async function handleUploadAvatar(options) {
  const formData = new FormData()
  formData.append('file', options.file)
  formData.append('category', 'avatar')
  try {
    const res = await uploadApi.uploadImage(formData)
    profileForm.avatar = res.data.url
    ElMessage.success('上传成功')
  } catch (e) {
    // error handled by interceptor
  }
}

async function handleSaveProfile() {
  savingProfile.value = true
  try {
    const userId = userStore.userInfo?._id
    if (!userId) {
      ElMessage.error('无法获取用户信息')
      return
    }
    await userApi.updateUser(userId, {
      nickname: profileForm.nickname,
      avatar: profileForm.avatar
    })
    // 更新 store 中的用户信息
    if (userStore.userInfo) {
      userStore.userInfo.nickname = profileForm.nickname
      userStore.userInfo.avatar = profileForm.avatar
    }
    ElMessage.success('保存成功')
  } catch (e) {
    // error handled by interceptor
  } finally {
    savingProfile.value = false
  }
}

async function handleChangePassword() {
  try {
    await passwordFormRef.value.validate()
  } catch (e) {
    return
  }

  savingPassword.value = true
  try {
    await authApi.changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })
    ElMessage.success('密码修改成功')
    passwordForm.oldPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
  } catch (e) {
    // error handled by interceptor
  } finally {
    savingPassword.value = false
  }
}

async function loadProfile() {
  loading.value = true
  try {
    // 如果 store 中没有用户信息，先获取
    if (!userStore.userInfo) {
      await userStore.getProfile()
    }
    if (userStore.userInfo) {
      profileForm.nickname = userStore.userInfo.nickname || ''
      profileForm.avatar = userStore.userInfo.avatar || ''
    }
  } catch (e) {
    // error handled by interceptor
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadProfile()
})
</script>

<style scoped>
.section-card {
  margin-bottom: 20px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
}

.avatar-upload {
  width: 100px;
}

.avatar-uploader {
  width: 100px;
  height: 100px;
}

.avatar-uploader :deep(.el-upload) {
  width: 100px;
  height: 100px;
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
  font-size: 20px;
}
</style>
