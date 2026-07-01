import { defineStore } from 'pinia'
import { trackApi } from '../api/track'

export const useTrackStore = defineStore('track', {
  state: () => ({
    tracks: [],
    currentTrack: null,
    loading: false
  }),

  actions: {
    async fetchTracks(params) {
      this.loading = true
      try {
        const res = await trackApi.getTracks(params)
        this.tracks = res.data.list || res.data || []
        return res
      } finally {
        this.loading = false
      }
    },

    async fetchTrackById(id) {
      this.loading = true
      try {
        const res = await trackApi.getTrack(id)
        this.currentTrack = res.data
        return res
      } finally {
        this.loading = false
      }
    }
  }
})
