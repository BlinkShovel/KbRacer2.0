import request from './request'

export const uploadApi = {
  uploadImage: (formData) => request.post('/upload/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  uploadBatch: (formData) => request.post('/upload/batch', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getImages: (params) => request.get('/upload/list', { params }),
  deleteImage: (filename) => request.delete(`/upload/${filename}`)
}
