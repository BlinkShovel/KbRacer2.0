/**
 * 格式化圈速时间（秒 → 分:秒.毫秒）
 * @param {number} seconds 圈速秒数
 * @returns {string} 格式化后的时间，如 "1:15.23"
 */
export function formatLapTime(seconds) {
  if (!seconds && seconds !== 0) return '-'
  const minutes = Math.floor(seconds / 60)
  const secs = (seconds % 60).toFixed(2)
  return `${minutes}:${secs.padStart(5, '0')}`
}

/**
 * 格式化日期
 * @param {string} dateStr 日期字符串
 * @returns {string} 格式化后的日期，如 "2026-06-08 14:30"
 */
export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const h = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${d} ${h}:${min}`
}
