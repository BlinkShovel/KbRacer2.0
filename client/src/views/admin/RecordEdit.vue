<template>
  <div class="page" v-loading="loading">
    <PageHeader :title="isEdit ? '编辑圈速记录' : '新增圈速记录'">
      <el-button @click="router.push('/admin/records')">返回</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </PageHeader>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" style="max-width: 700px">
      <!-- 赛道选择 -->
      <el-form-item label="赛道" prop="trackId">
        <el-select v-model="form.trackId" placeholder="请选择赛道" style="width: 100%" @change="handleTrackChange">
          <el-option v-for="t in trackList" :key="t._id" :label="t.name" :value="t._id" />
        </el-select>
      </el-form-item>

      <!-- 基本信息 -->
      <el-divider content-position="left">基本信息</el-divider>

      <el-form-item label="车型名称" prop="carName">
        <el-input v-model="form.carName" placeholder="请输入车型名称" />
      </el-form-item>

      <el-form-item label="圈速(秒)" prop="lapTimeSeconds">
        <el-input-number v-model="form.lapTimeSeconds" :min="0" :precision="2" :step="0.1" style="width: 100%" placeholder="输入圈速秒数" />
        <div class="form-tip" v-if="form.lapTimeSeconds">
          显示值：{{ formatLapTime(form.lapTimeSeconds) }}
        </div>
      </el-form-item>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="售价(万元)" prop="price">
            <el-input-number v-model="form.price" :min="0" :precision="1" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="马力展示文案" prop="horsepowerText">
            <el-input v-model="form.horsepowerText" placeholder="如 200+30（选填，自动计算数值）" @blur="onHorsepowerTextBlur" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="马力（用于排序）">
            <el-input :model-value="horsepowerDisplay" disabled placeholder="根据文案自动计算" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16" v-if="false">
        <el-col :span="12">
          <el-form-item label="马力数值(Ps)" prop="horsepower">
            <el-input-number v-model="form.horsepower" :min="0" :precision="0" style="width: 100%" />
            <div class="form-tip" v-if="form.horsepowerText && form.horsepower">自动计算: {{ form.horsepower }}</div>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="轮胎" prop="tire">
            <el-input v-model="form.tire" placeholder="轮胎型号" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="气温(℃)" prop="temperature">
            <el-input-number v-model="form.temperature" :precision="0" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="动力总成" prop="powertrain">
            <el-input v-model="form.powertrain" placeholder="如 3.0T H6 + 8PDK" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="尾速(km/h)" prop="topSpeed">
            <el-input-number v-model="form.topSpeed" :min="0" :precision="0" style="width: 100%" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="0-100加速(秒)" prop="acceleration0100">
            <el-input-number v-model="form.acceleration0100" :min="0" :precision="1" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="改装程度" prop="modLevel">
            <el-select v-model="form.modLevel" placeholder="选择改装程度" clearable style="width: 100%">
              <el-option label="-1（低规格）" :value="-1" />
              <el-option label="0（原厂）" :value="0" />
              <el-option label="1（轻度）" :value="1" />
              <el-option label="2（中度）" :value="2" />
              <el-option label="3（赛化）" :value="3" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 分类属性 -->
      <el-divider content-position="left">分类属性</el-divider>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="级别" prop="carCategory">
            <el-select v-model="form.carCategory" placeholder="选择级别" clearable style="width: 100%">
              <template v-for="g in CAR_LEVEL_GROUPS" :key="g.label || g.value">
                <el-option-group v-if="g.options" :label="g.label">
                  <el-option v-for="o in g.options" :key="o.value" :label="o.label" :value="o.value" />
                </el-option-group>
                <el-option v-else :label="g.label" :value="g.value" />
              </template>
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="改装" prop="isMod">
            <el-select v-model="form.isMod" placeholder="原厂/改装" clearable style="width: 100%">
              <el-option label="原厂" value="原厂" />
              <el-option label="改装" value="改装" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="动力" prop="fuelType">
            <el-select v-model="form.fuelType" placeholder="油/电" clearable style="width: 100%">
              <el-option label="油" value="油" />
              <el-option label="电" value="电" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="产地" prop="origin">
            <el-select v-model="form.origin" placeholder="选择产地" clearable style="width: 100%">
              <el-option label="国产" value="国产" />
              <el-option label="合资" value="合资" />
              <el-option label="进口" value="进口" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="国籍" prop="countryId">
            <el-select v-model="form.countryId" placeholder="选择国籍" clearable style="width: 100%">
              <el-option v-for="c in countryList" :key="c._id" :label="c.name" :value="c._id">
                <span style="display: flex; align-items: center; gap: 6px;">
                  <img v-if="c.flagUrl" :src="c.flagUrl" style="width: 20px; height: 14px; object-fit: cover; border-radius: 2px;" />
                  <span>{{ c.name }}</span>
                </span>
              </el-option>
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="车手" prop="driver">
            <el-input v-model="form.driver" placeholder="车手名称（可选）" />
          </el-form-item>
        </el-col>
      </el-row>

      <!-- 其他 -->
      <el-divider content-position="left">其他</el-divider>

      <el-form-item label="车型图片" prop="carImage">
        <el-upload
          class="car-image-uploader"
          :show-file-list="false"
          :before-upload="beforeUpload"
          :http-request="handleUploadImage"
        >
          <img v-if="form.carImage" :src="form.carImage" class="car-image-preview" />
          <div v-else class="car-image-placeholder">
            <el-icon><Plus /></el-icon>
            <span>点击上传</span>
          </div>
        </el-upload>
      </el-form-item>

      <el-form-item label="链接" prop="link">
        <el-input v-model="form.link" placeholder="视频/文章链接" />
      </el-form-item>

      <el-form-item label="链接标题" prop="linkTitle">
        <el-input v-model="form.linkTitle" placeholder="链接显示文案（如：百度），留空则显示'查看'" />
      </el-form-item>

      <el-form-item label="备注" prop="note">
        <el-input v-model="form.note" type="textarea" :rows="2" placeholder="备注信息" />
      </el-form-item>

      <el-form-item label="是否发布" prop="isPublished">
        <el-switch v-model="form.isPublished" />
      </el-form-item>

      <template v-if="isEdit">
        <el-divider content-position="left">记录信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="创建时间">
              <el-input :model-value="formatDate(timestamps.createdAt)" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="修改时间">
              <el-input :model-value="formatDate(timestamps.updatedAt)" disabled />
            </el-form-item>
          </el-col>
        </el-row>
      </template>
    </el-form>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { recordApi } from '@/api/record'
import { trackApi } from '@/api/track'
import { uploadApi } from '@/api/upload'
import { countryApi } from '@/api/country'
import { formatLapTime, formatDate } from '@/utils/format'
import { CAR_LEVEL_GROUPS } from '@/utils/carLevel'
import PageHeader from '@/components/common/PageHeader.vue'

const router = useRouter()
const route = useRoute()

const isEdit = computed(() => !!route.params.id)
const loading = ref(false)
const saving = ref(false)
const formRef = ref(null)
const trackList = ref([])
const countryList = ref([])
// 只读时间戳（独立于 form，避免污染提交体）
const timestamps = reactive({ createdAt: '', updatedAt: '' })

const form = reactive({
  trackId: '',
  carName: '',
  lapTimeSeconds: null,
  price: null,
  horsepower: null,
  horsepowerText: '',
  tire: '',
  temperature: null,
  powertrain: '',
  topSpeed: null,
  acceleration0100: null,
  modLevel: null,
  carCategory: '',
  carSubCategory: '',
  isMod: '',
  fuelType: '',
  origin: '',
  countryId: '',
  driver: '',
  carImage: '',
  link: '',
  linkTitle: '',
  note: '',
  isPublished: true
})

const rules = {
  trackId: [{ required: true, message: '请选择赛道', trigger: 'change' }],
  carName: [{ required: true, message: '车型名称不能为空', trigger: 'blur' }],
  lapTimeSeconds: [{ required: true, message: '圈速不能为空', trigger: 'blur' }]
}

async function fetchTracks() {
  try {
    const res = await trackApi.getTracks({ pageSize: 100 })
    trackList.value = res.data.list || []
  } catch (e) { /* ignore */ }
}

async function fetchCountries() {
  try {
    const res = await countryApi.getCountries({ pageSize: 200 })
    countryList.value = res.data.list || res.data || []
  } catch (e) { /* ignore */ }
}

function handleTrackChange() {
  // 切换赛道时不需要额外操作，仅记录 trackId
}

// 马力：根据“马力展示文案”实时提取所有数字求和（仅展示，不可编辑）
const horsepowerDisplay = computed(() => {
  if (!form.horsepowerText) return ''
  const nums = String(form.horsepowerText).match(/\d+(\.\d+)?/g)
  if (!nums) return ''
  return nums.reduce((sum, n) => sum + parseFloat(n), 0)
})

function onHorsepowerTextBlur() {
  // 从马力文本中自动提取数值（提取所有数字求和）
  if (form.horsepowerText) {
    const nums = form.horsepowerText.match(/\d+(\.\d+)?/g)
    if (nums) {
      form.horsepower = nums.reduce((sum, n) => sum + parseFloat(n), 0)
    }
  }
}

function beforeUpload(file) {
  const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  if (!isImage) { ElMessage.error('只能上传 JPG/PNG/WebP 格式图片'); return false }
  if (file.size / 1024 / 1024 > 5) { ElMessage.error('图片大小不能超过 5MB'); return false }
  return true
}

async function handleUploadImage(options) {
  const formData = new FormData()
  formData.append('file', options.file)
  formData.append('category', 'car')
  try {
    const res = await uploadApi.uploadImage(formData)
    form.carImage = res.data.url
    ElMessage.success('上传成功')
  } catch (e) { /* ignore */ }
}

async function handleSave() {
  try {
    await formRef.value.validate()
  } catch (e) { return }

  saving.value = true
  try {
    if (isEdit.value) {
      await recordApi.updateRecord(route.params.id, { ...form })
    } else {
      await recordApi.createRecord({ ...form })
    }
    ElMessage.success('保存成功')
    router.push('/admin/records')
  } catch (e) { /* error handled by interceptor */ } finally {
    saving.value = false
  }
}

async function fetchRecord() {
  if (!isEdit.value) return
  loading.value = true
  try {
    const res = await recordApi.getRecord(route.params.id)
    const data = res.data
    Object.keys(form).forEach(key => {
      if (data[key] !== undefined) form[key] = data[key]
    })
    timestamps.createdAt = data.createdAt
    timestamps.updatedAt = data.updatedAt
    // 兼容旧数据：horsepowerText 为空时用 horsepower 数值填充
    if (!form.horsepowerText && form.horsepower != null) {
      form.horsepowerText = String(form.horsepower)
    }
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await Promise.all([fetchTracks(), fetchCountries()])
  if (isEdit.value) {
    await fetchRecord()
  }
})
</script>

<style scoped>
.form-tip {
  font-size: 12px;
  color: #67c23a;
  margin-top: 4px;
}

.car-image-uploader :deep(.el-upload) {
  width: 120px;
  height: 120px;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  transition: border-color 0.3s;
}
.car-image-uploader :deep(.el-upload:hover) {
  border-color: #409eff;
}
.car-image-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.car-image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #909399;
  gap: 4px;
}
.car-image-placeholder .el-icon {
  font-size: 24px;
}
</style>
