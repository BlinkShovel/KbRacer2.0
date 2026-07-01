import request from './request'

export const countryApi = {
  getCountries: (params) => request.get('/countries', { params }),
  getAllCountries: () => request.get('/countries/all'),
  createCountry: (data) => request.post('/countries', data),
  updateCountry: (id, data) => request.put(`/countries/${id}`, data),
  deleteCountry: (id) => request.delete(`/countries/${id}`)
}
