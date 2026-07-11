import request from './request'

export const recordApi = {
  getRecords: (params, config = {}) => request.get('/records', { params, ...config }),
  getRecord: (id, config = {}) => request.get(`/records/${id}`, config),
  createRecord: (data) => request.post('/records', data),
  updateRecord: (id, data) => request.put(`/records/${id}`, data),
  deleteRecord: (id) => request.delete(`/records/${id}`),
  batchDelete: (ids) => request.delete('/records/batch', { data: { ids } }),
  batchUpdate: (records) => request.put('/records/batch', { records }),
  importRecords: (formData) => request.post('/records/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  exportRecords: (trackId) => request.get(`/records/export/${trackId}`)
}
