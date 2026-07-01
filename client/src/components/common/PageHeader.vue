<template>
  <div class="page-header">
    <h2 class="page-header__title">{{ title }}</h2>
    <div class="page-header__actions">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true
  }
})
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.page-header__title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.page-header__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
