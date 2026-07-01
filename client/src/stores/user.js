import { defineStore } from 'pinia'
import { authApi } from '../api/auth'
import router from '../router'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    userInfo: null
  }),

  getters: {
    isLoggedIn: (state) => !!state.token
  },

  actions: {
    setToken(token) {
      this.token = token
      localStorage.setItem('token', token)
    },

    async login(loginForm) {
      const res = await authApi.login(loginForm)
      const { token, user } = res.data
      this.setToken(token)
      this.userInfo = user
      return res
    },

    async logout() {
      try {
        await authApi.logout()
      } catch (e) {
        // 忽略退出登录接口错误
      }
      this.token = ''
      this.userInfo = null
      localStorage.removeItem('token')
      router.push('/admin/login')
    },

    async getProfile() {
      const res = await authApi.getProfile()
      this.userInfo = res.data
      return res
    }
  }
})
