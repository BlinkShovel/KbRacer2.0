<template>
  <div class="page" v-loading="loading">
    <PageHeader :title="`表头配置 - ${trackName}`">
      <el-button @click="router.push('/admin/tracks')">返回</el-button>
      <el-button @click="handleReset">重置默认</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </PageHeader>

    <!-- 字段配置区 -->
    <el-card class="config-section">
      <template #header>
        <div class="section-header">
          <span>字段配置</span>
          <el-button type="primary" size="small" :icon="Plus" @click="openFieldDialog(null)">添加字段</el-button>
        </div>
      </template>

      <el-table :data="fields" border>
        <el-table-column label="排序" width="60" align="center">
          <template #default>
            <span class="drag-handle">⋮⋮</span>
          </template>
        </el-table-column>
        <el-table-column prop="key" label="字段标识" min-width="120" />
        <el-table-column prop="label" label="显示名称" min-width="120" />
        <el-table-column prop="type" label="类型" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="width" label="列宽" width="80" align="center" />
        <el-table-column label="可排序" width="80" align="center">
          <template #default="{ row }"><el-icon v-if="row.sortable" color="#67c23a"><Check /></el-icon></template>
        </el-table-column>
        <el-table-column label="必填" width="80" align="center">
          <template #default="{ row }"><el-icon v-if="row.required" color="#67c23a"><Check /></el-icon></template>
        </el-table-column>
        <el-table-column label="可见" width="80" align="center">
          <template #default="{ row }"><el-icon v-if="row.isVisible" color="#67c23a"><Check /></el-icon></template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center">
          <template #default="{ row, $index }">
            <el-button link size="small" :disabled="$index === 0" @click="moveField($index, -1)">↑</el-button>
            <el-button link size="small" :disabled="$index === fields.length - 1" @click="moveField($index, 1)">↓</el-button>
            <el-button type="primary" link @click="openFieldDialog($index)">编辑</el-button>
            <el-button type="danger" link @click="removeField($index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 筛选器配置区 -->
    <el-card class="config-section">
      <template #header>
        <div class="section-header">
          <span>筛选器配置</span>
          <el-button type="primary" size="small" :icon="Plus" @click="openFilterDialog(null)">添加筛选器</el-button>
        </div>
      </template>

      <el-table :data="filters" border>
        <el-table-column prop="label" label="显示名称" min-width="120" />
        <el-table-column prop="fieldKey" label="关联字段" min-width="120" />
        <el-table-column prop="type" label="类型" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small">{{ row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="选项数" width="80" align="center">
          <template #default="{ row }">{{ row.options?.length || 0 }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row, $index }">
            <el-button type="primary" link @click="openFilterDialog($index)">编辑</el-button>
            <el-button type="danger" link @click="removeFilter($index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 字段编辑 Dialog -->
    <el-dialog v-model="fieldDialogVisible" :title="fieldEditIndex !== null ? '编辑字段' : '添加字段'" width="500px" destroy-on-close>
      <el-form :model="fieldForm" label-width="100px">
        <el-form-item label="字段标识" required>
          <el-input v-model="fieldForm.key" placeholder="如 horsepower" />
        </el-form-item>
        <el-form-item label="显示名称" required>
          <el-input v-model="fieldForm.label" placeholder="如 马力(Ps)" />
        </el-form-item>
        <el-form-item label="字段类型">
          <el-select v-model="fieldForm.type" style="width: 100%">
            <el-option label="文本 (text)" value="text" />
            <el-option label="数字 (number)" value="number" />
            <el-option label="数值+文本 (number_text)" value="number_text" />
            <el-option label="图片 (image)" value="image" />
            <el-option label="链接 (link)" value="link" />
            <el-option label="标签 (tag)" value="tag" />
            <el-option label="评级 (rating)" value="rating" />
            <el-option label="自动排名 (auto_rank)" value="auto_rank" />
            <el-option label="圈速 (lapTime)" value="lapTime" />
            <el-option label="国籍 (country)" value="country" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="列宽(px)">
              <el-input-number v-model="fieldForm.width" :min="0" :step="10" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位">
              <el-input v-model="fieldForm.unit" placeholder="如 Ps、℃" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="选项">
          <div class="checkbox-group">
            <el-checkbox v-model="fieldForm.sortable">可排序</el-checkbox>
            <el-checkbox v-model="fieldForm.filterable">可筛选</el-checkbox>
            <el-checkbox v-model="fieldForm.required">必填</el-checkbox>
            <el-checkbox v-model="fieldForm.isVisible">前端显示</el-checkbox>
            <el-checkbox v-model="fieldForm.enableValueMap">自定义值映射</el-checkbox>
          </div>
        </el-form-item>
        <!-- tag/select/rating 类型的选项 -->
        <el-form-item label="下拉选项" v-if="['tag', 'rating'].includes(fieldForm.type)">
          <div class="options-editor">
            <div v-for="(opt, i) in fieldForm.options" :key="i" class="option-row">
              <el-input v-model="opt.label" placeholder="显示文本" size="small" style="width: 120px" />
              <el-input v-model="opt.value" placeholder="值" size="small" style="width: 120px" />
              <el-button type="danger" link size="small" @click="fieldForm.options.splice(i, 1)">删除</el-button>
            </div>
            <el-button type="primary" link size="small" @click="fieldForm.options.push({ label: '', value: '' })">+ 添加选项</el-button>
          </div>
        </el-form-item>
        <!-- 自定义值映射：原始值 → 显示文字（如改装程度 0/1/2/3 → 原厂/轻度/…） -->
        <el-form-item label="值映射" v-if="fieldForm.enableValueMap">
          <div class="options-editor">
            <div class="map-hint">原始值需与数据一致（如 0、1、-1），命中后前台展示对应文字，未命中则显示原值</div>
            <div v-for="(opt, i) in fieldForm.options" :key="i" class="option-row">
              <el-input v-model="opt.value" placeholder="原始值" size="small" style="width: 110px" />
              <span class="map-arrow">→</span>
              <el-input v-model="opt.label" placeholder="显示文字" size="small" style="width: 110px" />
              <el-button type="danger" link size="small" @click="fieldForm.options.splice(i, 1)">删除</el-button>
            </div>
            <el-button type="primary" link size="small" @click="fieldForm.options.push({ value: '', label: '' })">+ 添加映射</el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="fieldDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmField">确定</el-button>
      </template>
    </el-dialog>

    <!-- 筛选器编辑 Dialog -->
    <el-dialog v-model="filterDialogVisible" :title="filterEditIndex !== null ? '编辑筛选器' : '添加筛选器'" width="500px" destroy-on-close>
      <el-form :model="filterForm" label-width="100px">
        <el-form-item label="显示名称" required>
          <el-input v-model="filterForm.label" placeholder="如 级别" />
        </el-form-item>
        <el-form-item label="关联字段" required>
          <el-input v-model="filterForm.fieldKey" placeholder="如 carCategory" />
        </el-form-item>
        <el-form-item label="筛选标识">
          <el-input v-model="filterForm.key" placeholder="如 carCategory（默认同关联字段）" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="filterForm.type" style="width: 100%">
            <el-option label="下拉选择 (select)" value="select" />
            <el-option label="范围 (range)" value="range" />
          </el-select>
        </el-form-item>
        <el-form-item label="选项">
          <div class="options-editor">
            <div v-for="(opt, i) in filterForm.options" :key="i" class="option-row">
              <el-input v-model="opt.label" placeholder="显示文本" size="small" style="width: 120px" />
              <el-input v-model="opt.value" placeholder="值" size="small" style="width: 120px" />
              <el-button type="danger" link size="small" @click="filterForm.options.splice(i, 1)">删除</el-button>
            </div>
            <el-button type="primary" link size="small" @click="filterForm.options.push({ label: '', value: '' })">+ 添加选项</el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="filterDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmFilter">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute, onBeforeRouteLeave } from 'vue-router'
import { Plus, Check } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { columnApi } from '@/api/column'
import { trackApi } from '@/api/track'
import PageHeader from '@/components/common/PageHeader.vue'

const router = useRouter()
const route = useRoute()
const trackId = route.params.id

const loading = ref(false)
const saving = ref(false)
const trackName = ref('')
const fields = ref([])
const filters = ref([])
const dirty = ref(false)

// 字段编辑
const fieldDialogVisible = ref(false)
const fieldEditIndex = ref(null)
const fieldForm = reactive({
  key: '', label: '', type: 'text', width: 0, sortable: false,
  filterable: false, required: false, isVisible: true, sortOrder: 0,
  options: [], unit: '', enableValueMap: false
})

// 筛选器编辑
const filterDialogVisible = ref(false)
const filterEditIndex = ref(null)
const filterForm = reactive({
  key: '', label: '', type: 'select', fieldKey: '', options: []
})

async function fetchData() {
  loading.value = true
  try {
    const [trackRes, configRes] = await Promise.all([
      trackApi.getTrack(trackId),
      columnApi.getColumnConfig(trackId)
    ])
    trackName.value = trackRes.data.name || ''
    fields.value = JSON.parse(JSON.stringify(configRes.data.fields || []))
    filters.value = JSON.parse(JSON.stringify(configRes.data.filters || []))
    dirty.value = false
  } catch (e) { /* ignore */ } finally {
    loading.value = false
  }
}

function openFieldDialog(index) {
  fieldEditIndex.value = index
  if (index !== null) {
    Object.assign(fieldForm, JSON.parse(JSON.stringify(fields.value[index])))
    fieldForm.options = JSON.parse(JSON.stringify(fields.value[index].options || []))
    fieldForm.enableValueMap = fields.value[index].enableValueMap || false
  } else {
    Object.assign(fieldForm, {
      key: '', label: '', type: 'text', width: 0, sortable: false,
      filterable: false, required: false, isVisible: true, sortOrder: fields.value.length + 1,
      options: [], unit: '', enableValueMap: false
    })
  }
  fieldDialogVisible.value = true
}

function confirmField() {
  if (!fieldForm.key || !fieldForm.label) {
    ElMessage.warning('字段标识和显示名称不能为空')
    return
  }
  const data = JSON.parse(JSON.stringify(fieldForm))
  if (fieldEditIndex.value !== null) {
    fields.value[fieldEditIndex.value] = data
  } else {
    fields.value.push(data)
  }
  dirty.value = true
  fieldDialogVisible.value = false
}

function moveField(index, direction) {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= fields.value.length) return
  const arr = fields.value
  ;[arr[index], arr[newIndex]] = [arr[newIndex], arr[index]]
  fields.value = [...arr]
  dirty.value = true
}

function removeField(index) {
  fields.value.splice(index, 1)
  dirty.value = true
}

function openFilterDialog(index) {
  filterEditIndex.value = index
  if (index !== null) {
    Object.assign(filterForm, JSON.parse(JSON.stringify(filters.value[index])))
    filterForm.options = JSON.parse(JSON.stringify(filters.value[index].options || []))
  } else {
    Object.assign(filterForm, { key: '', label: '', type: 'select', fieldKey: '', options: [] })
  }
  filterDialogVisible.value = true
}

function confirmFilter() {
  if (!filterForm.label || !filterForm.fieldKey) {
    ElMessage.warning('显示名称和关联字段不能为空')
    return
  }
  const data = JSON.parse(JSON.stringify(filterForm))
  if (!data.key) data.key = data.fieldKey
  if (filterEditIndex.value !== null) {
    filters.value[filterEditIndex.value] = data
  } else {
    filters.value.push(data)
  }
  dirty.value = true
  filterDialogVisible.value = false
}

function removeFilter(index) {
  filters.value.splice(index, 1)
  dirty.value = true
}

async function handleSave() {
  saving.value = true
  try {
    // 更新 sortOrder
    fields.value.forEach((f, i) => { f.sortOrder = i + 1 })
    await columnApi.updateColumnConfig(trackId, { fields: fields.value, filters: filters.value })
    ElMessage.success('保存成功')
    dirty.value = false
  } catch (e) { /* ignore */ } finally {
    saving.value = false
  }
}

async function handleReset() {
  try {
    await ElMessageBox.confirm('将重置为默认表头配置，当前修改将丢失，是否继续？', '确认重置', {
      confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning'
    })
    await columnApi.resetColumnConfig(trackId)
    ElMessage.success('已重置为默认配置')
    fetchData()
  } catch (e) { /* cancelled */ }
}

onBeforeRouteLeave((to, from, next) => {
  if (dirty.value) {
    ElMessageBox.confirm('有未保存的修改，确定离开？', '提示', {
      confirmButtonText: '确定离开', cancelButtonText: '继续编辑', type: 'warning'
    }).then(() => next()).catch(() => next(false))
  } else {
    next()
  }
})

onMounted(() => { fetchData() })
</script>

<style scoped>
.config-section {
  margin-bottom: 20px;
}
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.drag-handle {
  cursor: grab;
  color: #909399;
  font-size: 16px;
  letter-spacing: -2px;
}
.checkbox-group {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.options-editor {
  width: 100%;
}
.option-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.map-hint {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
  line-height: 1.5;
}
.map-arrow {
  color: #909399;
  font-weight: bold;
}
</style>
