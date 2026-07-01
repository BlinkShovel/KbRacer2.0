import request from './request'

export const columnApi = {
  getColumnConfig: (trackId) => request.get(`/columns/track/${trackId}`),
  updateColumnConfig: (trackId, data) => request.put(`/columns/track/${trackId}`, data),
  resetColumnConfig: (trackId) => request.post(`/columns/track/${trackId}/reset`)
}
