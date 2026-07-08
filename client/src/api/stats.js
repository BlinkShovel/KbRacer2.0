import request from './request'

export const statsApi = {
  getOverview: () => request.get('/stats/overview'),
  getRanking: (trackId, params) => request.get(`/stats/ranking/${trackId}`, { params }),
  getCompare: (params) => request.get('/stats/compare', { params }),
  getDistribution: (params) => request.get('/stats/distribution', { params }),
  getVisitTrend: (params) => request.get('/stats/visits', { params })
}
