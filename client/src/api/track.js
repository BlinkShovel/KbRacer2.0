import request from './request'

export const trackApi = {
  getTracks: (params) => request.get('/tracks', { params }),
  getTrack: (id) => request.get(`/tracks/${id}`),
  createTrack: (data) => request.post('/tracks', data),
  updateTrack: (id, data) => request.put(`/tracks/${id}`, data),
  deleteTrack: (id) => request.delete(`/tracks/${id}`)
}
