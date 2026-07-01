<template>
  <el-dialog
    v-model="visible"
    :title="title"
    width="420px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <p>{{ message }}</p>
    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="danger" :loading="loading" @click="handleConfirm">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const visible = ref(false)
const loading = ref(false)

const props = defineProps({
  title: {
    type: String,
    default: '确认删除'
  },
  message: {
    type: String,
    default: '确定删除该数据？此操作不可撤销'
  }
})

let confirmCallback = null

function open(callback) {
  confirmCallback = callback
  visible.value = true
}

async function handleConfirm() {
  if (!confirmCallback) {
    visible.value = false
    return
  }

  loading.value = true
  try {
    await confirmCallback()
    visible.value = false
    ElMessage.success('删除成功')
  } catch (e) {
    // 错误已在拦截器中处理
  } finally {
    loading.value = false
  }
}

function handleClose() {
  visible.value = false
  confirmCallback = null
}

defineExpose({ open })
</script>

<script>
import { ref as vueRef } from 'vue'

/**
 * 确认删除 composable
 * 用法：
 * const { confirmRef, confirm } = useConfirm()
 * confirm(() => api.deleteSomething(id))
 */
export function useConfirm() {
  const confirmRef = vueRef(null)

  function confirm(callback) {
    if (confirmRef.value) {
      confirmRef.value.open(callback)
    }
  }

  return { confirmRef, confirm }
}
</script>
