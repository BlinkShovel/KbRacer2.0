<template>
  <el-input
    v-model="localValue"
    :placeholder="placeholder"
    :prefix-icon="Search"
    clearable
    @clear="handleInput"
  />
</template>

<script setup>
import { ref, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: '搜索...'
  },
  debounce: {
    type: Number,
    default: 300
  }
})

const emit = defineEmits(['update:modelValue'])

const localValue = ref(props.modelValue)
let timer = null

watch(() => props.modelValue, (val) => {
  if (val !== localValue.value) {
    localValue.value = val
  }
})

function handleInput() {
  clearTimeout(timer)
  timer = setTimeout(() => {
    emit('update:modelValue', localValue.value)
  }, props.debounce)
}

// 监听本地值变化
watch(localValue, () => {
  handleInput()
})
</script>
