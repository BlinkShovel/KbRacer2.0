import request from './request'

export const logApi = {
  getLogs: (params) => request.get('/logs', { params })
}
