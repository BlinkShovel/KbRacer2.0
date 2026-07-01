import request from './request'

export const recordApi = {
  getRecords: (params) => request.get('/records', { params }),
  getRecord: (id) => request.get(`/records/${id}`),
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
