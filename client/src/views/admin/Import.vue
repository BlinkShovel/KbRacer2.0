<template>
  <div class="page" v-loading="loading">
    <PageHeader title="数据导入" />

    <el-steps :active="step" finish-status="success" class="import-steps">
      <el-step title="选择赛道" />
      <el-step title="上传文件" />
      <el-step title="预览确认" />
      <el-step title="导入完成" />
    </el-steps>

    <div class="step-content">
      <!-- Step 1: 选择赛道 -->
      <div v-if="step === 0" class="step-panel">
        <el-form label-position="top" style="max-width: 400px">
          <el-form-item label="目标赛道" required>
            <el-select v-model="selectedTrack" placeholder="请选择目标赛道" style="width: 100%">
              <el-option v-for="t in trackList" :key="t._id" :label="t.name" :value="t._id" />
            </el-select>
          </el-form-item>
        </el-form>
        <div class="step-actions">
          <el-button type="primary" :disabled="!selectedTrack" @click="step = 1">下一步</el-button>
        </div>
      </div>

      <!-- Step 2: 上传文件 -->
      <div v-if="step === 1" class="step-panel">
        <el-upload
          ref="uploadRef"
          drag
          :auto-upload="false"
          :limit="1"
          accept=".json"
          :on-change="handleFileChange"
          :on-exceed="handleExceed"
          class="upload-area"
        >
          <el-icon class="upload-icon"><UploadFilled /></el-icon>
          <div class="el-upload__text">将 JSON 文件拖到此处，或 <em>点击上传</em></div>
          <template #tip>
            <div class="el-upload__tip">支持 .json 文件，最大 10MB</div>
          </template>
        </el-upload>
        <div class="step-actions">
          <el-button @click="step = 0">上一步</el-button>
          <el-button type="primary" :disabled="!file" @click="parseFile">下一步</el-button>
        </div>
      </div>

      <!-- Step 3: 预览确认 -->
      <div v-if="step === 2" class="step-panel">
        <p class="preview-info">解析到 <strong>{{ previewTotal }}</strong> 条记录，预览前 5 条：</p>
        <el-table :data="previewData" border stripe style="margin-bottom: 16px">
          <el-table-column prop="carName" label="车型" min-width="140" />
          <el-table-column label="圈速" width="100">
            <template #default="{ row }">{{ row.lapTimeSeconds ? formatLapTime(row.lapTimeSeconds) : '-' }}</template>
          </el-table-column>
          <el-table-column label="马力" min-width="140">
            <template #default="{ row }">
              <span v-if="row.horsepowerText">{{ row.horsepowerText }} ({{ row.horsepower ?? '' }})</span>
              <span v-else>{{ row.horsepower ?? '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="price" label="售价" width="80" />
          <el-table-column prop="tire" label="轮胎" min-width="100" />
          <el-table-column prop="powertrain" label="动力总成" min-width="100" />
          <el-table-column prop="topSpeed" label="尾速" width="80" />
          <el-table-column prop="carCategory" label="级别" width="60" />
          <el-table-column prop="origin" label="产地" width="70" />
          <el-table-column prop="fuelType" label="油电" width="60" />
        </el-table>
        <el-alert type="warning" :closable="false" show-icon>
          注意：导入将追加数据，不会覆盖已有记录
        </el-alert>
        <div class="step-actions">
          <el-button @click="step = 1">上一步</el-button>
          <el-button type="primary" :loading="importing" @click="doImport">确认导入</el-button>
        </div>
      </div>

      <!-- Step 4: 导入完成 -->
      <div v-if="step === 3" class="step-panel result-panel">
        <el-result icon="success" title="导入完成">
          <template #sub-title>
            <p>成功导入 <strong>{{ importResult.imported }}</strong> 条记录</p>
            <p v-if="importResult.total - importResult.imported > 0">
              跳过 {{ importResult.total - importResult.imported }} 条（数据格式异常）
            </p>
          </template>
          <template #extra>
            <el-button type="primary" @click="router.push('/admin/records')">返回记录列表</el-button>
            <el-button @click="resetImport">继续导入</el-button>
          </template>
        </el-result>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { UploadFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { trackApi } from '@/api/track'
import { recordApi } from '@/api/record'
import { formatLapTime } from '@/utils/format'
import PageHeader from '@/components/common/PageHeader.vue'

const router = useRouter()

const loading = ref(false)
const step = ref(0)
const trackList = ref([])
const selectedTrack = ref('')
const file = ref(null)
const parsedData = ref([])
const previewData = ref([])
const previewTotal = ref(0)
const importing = ref(false)
const importResult = ref({ imported: 0, total: 0 })
const uploadRef = ref(null)

async function fetchTracks() {
  try {
    const res = await trackApi.getTracks({ pageSize: 100 })
    trackList.value = res.data.list || []
  } catch (e) { /* ignore */ }
}

function handleFileChange(uploadFile) {
  if (uploadFile.raw.size > 10 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 10MB')
    file.value = null
    return
  }
  file.value = uploadFile.raw
}

function handleExceed() {
  ElMessage.warning('只能上传一个文件')
}

async function parseFile() {
  if (!file.value) return
  try {
    const text = await file.value.text()
    let data = JSON.parse(text)
    if (!Array.isArray(data)) {
      if (data.data && Array.isArray(data.data)) data = data.data
      else if (data.records && Array.isArray(data.records)) data = data.records
      else { ElMessage.error('JSON 文件内容应为数组格式'); return }
    }
    parsedData.value = data
    previewTotal.value = data.length
    // 前端做字段映射，预览时显示正确的映射结果
    previewData.value = data.slice(0, 5).map(item => mapRecord(item))
    step.value = 2
  } catch (e) {
    ElMessage.error('JSON 文件解析失败，请检查格式')
  }
}

/**
 * 前端字段映射（与后端 recordController fieldMapping 保持一致）
 * 将各种自定义字段名映射为 schema 字段名
 */
function mapRecord(item) {
  // 字段名映射表：自定义key → schema字段名 + 类型
  const mapping = {
    '排名': ['rank', 'num'], 'rank': ['rank', 'num'],
    '车型': ['carName', 'str'], 'carName': ['carName', 'str'], 'car': ['carName', 'str'],
    '售价(万)': ['price', 'num'], '售价': ['price', 'num'], 'price': ['price', 'num'],
    '马力(Ps)': ['horsepower', 'num'], '马力数值': ['horsepower', 'num'],
    'horsepower': ['horsepower', 'num'],
    '马力展示': ['horsepowerText', 'str'], '马力文案': ['horsepowerText', 'str'],
    'hp_content': ['horsepowerText', 'str'], 'horsepowerText': ['horsepowerText', 'str'],
    '圈速': ['lapTimeSeconds', 'lap'], 'lapTimeSeconds': ['lapTimeSeconds', 'lap'],
    'speed': ['lapTimeSeconds', 'lap'], 'lapTime': ['lapTimeSeconds', 'lap'],
    '轮胎': ['tire', 'str'], 'tire': ['tire', 'str'], 'tyre': ['tire', 'str'],
    '气温(℃)': ['temperature', 'num'], '气温': ['temperature', 'num'], 'temperature': ['temperature', 'num'],
    '动力总成': ['powertrain', 'str'], 'powertrain': ['powertrain', 'str'], 'Powertrain': ['powertrain', 'str'],
    '尾速(km/h)': ['topSpeed', 'num'], '尾速': ['topSpeed', 'num'],
    'topSpeed': ['topSpeed', 'num'], 'limit': ['topSpeed', 'num'],
    '0-100': ['acceleration0100', 'num'], '0-100加速': ['acceleration0100', 'num'],
    'acceleration0100': ['acceleration0100', 'num'], 'accelerate': ['acceleration0100', 'num'],
    '改装程度': ['modLevel', 'num'], 'modLevel': ['modLevel', 'num'], 'mods': ['modLevel', 'num'],
    '链接': ['link', 'str'], 'link': ['link', 'str'],
    '链接标题': ['linkTitle', 'str'], 'linkTitle': ['linkTitle', 'str'], 'Btitle': ['linkTitle', 'str'],
    'BID': ['link', 'bilibili'],
    '车手': ['driver', 'str'], 'driver': ['driver', 'str'],
    '图片': ['carImage', 'str'], 'carImage': ['carImage', 'str'],
    '级别': ['carCategory', 'str'], 'carCategory': ['carCategory', 'str'], 'lv': ['carCategory', 'str'],
    '子分类': ['carSubCategory', 'str'], 'carSubCategory': ['carSubCategory', 'str'],
    '产地': ['origin', 'str'], 'origin': ['origin', 'str'],
    'producer': ['origin', 'producer'],
    '国籍': ['countryId', 'str'], 'countryId': ['countryId', 'str'], 'nationality': ['countryId', 'str'],
    '油电': ['fuelType', 'str'], 'fuelType': ['fuelType', 'str'],
    'powerType': ['fuelType', 'powerType'],
    '备注': ['note', 'str'], 'note': ['note', 'str'],
    'year': ['note', 'year'],
  }
  const doc = {}
  for (const [key, value] of Object.entries(item)) {
    const m = mapping[key]
    if (!m) continue
    const [field, type] = m
    if (type === 'num') {
      const n = parseFloat(value)
      if (!isNaN(n)) doc[field] = n
    } else if (type === 'lap') {
      // 解析圈速: 数字直接用，"1:05.32" 格式解析
      if (typeof value === 'number') { doc[field] = value }
      else if (typeof value === 'string') {
        const parts = value.split(':')
        if (parts.length === 2) doc[field] = parseFloat(parts[0]) * 60 + parseFloat(parts[1])
        else { const n = parseFloat(value); if (!isNaN(n)) doc[field] = n }
      }
    } else if (type === 'bilibili') {
      const bv = String(value).trim()
      if (bv && bv !== '--') doc[field] = `https://www.bilibili.com/video/${bv}`
    } else if (type === 'producer') {
      doc[field] = ({ '0': '国产', '1': '合资', '2': '进口' })[String(value)] || String(value)
    } else if (type === 'powerType') {
      doc[field] = ({ '0': '油', '1': '电', '2': '混动' })[String(value)] || String(value)
    } else if (type === 'year') {
      if (value && value !== '--' && !doc.note) doc[field] = `${value}款`
    } else if (value !== null && value !== undefined) {
      doc[field] = String(value)
    }
  }
  return doc
}

async function doImport() {
  importing.value = true
  try {
    const formData = new FormData()
    formData.append('file', file.value)
    formData.append('trackId', selectedTrack.value)
    const res = await recordApi.importRecords(formData)
    importResult.value = {
      imported: res.data.imported || 0,
      total: res.data.total || previewTotal.value
    }
    step.value = 3
  } catch (e) {
    ElMessage.error('导入失败，请稍后重试')
  } finally {
    importing.value = false
  }
}

function resetImport() {
  step.value = 0
  selectedTrack.value = ''
  file.value = null
  parsedData.value = []
  previewData.value = []
  previewTotal.value = 0
  importResult.value = { imported: 0, total: 0 }
}

onMounted(() => { fetchTracks() })
</script>

<style scoped>
.import-steps {
  margin-bottom: 32px;
}
.step-content {
  max-width: 700px;
}
.step-panel {
  min-height: 200px;
}
.step-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}
.upload-area {
  width: 100%;
}
.upload-icon {
  font-size: 48px;
  color: #c0c4cc;
  margin-bottom: 8px;
}
.preview-info {
  margin-bottom: 12px;
  color: #606266;
}
.result-panel {
  display: flex;
  justify-content: center;
}
</style>
