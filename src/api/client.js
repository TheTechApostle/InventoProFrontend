import axios from 'axios'
import toast from 'react-hot-toast'

const API_URL = import.meta.env.VITE_API_URL

export const BASE_URL = `${API_URL}/api/v1`
// export const BASE_URL = '/api/v1'

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor — inject auth headers ────────────────────────────────
api.interceptors.request.use((config) => {
  const state = JSON.parse(localStorage.getItem('inventopro-auth') || '{}')
  const { accessToken, tenant } = state?.state || {}
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  if (tenant?.slug) config.headers['X-Tenant-Slug'] = tenant.slug
  return config
})

// ── Response interceptor — handle 401 + refresh ──────────────────────────────
let isRefreshing = false
let refreshQueue = []

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config

    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject })
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        })
      }

      original._retry = true
      isRefreshing = true

      const state = JSON.parse(localStorage.getItem('inventopro-auth') || '{}')
      const refreshToken = state?.state?.refreshToken

      try {
        const res = await axios.post(`${BASE_URL}/auth/token/refresh/`, { refresh: refreshToken })
        const newAccess = res.data.access

        // Update store
        const { useAuthStore } = await import('../store/authStore')
        useAuthStore.getState().updateAccessToken(newAccess)

        // Drain queue
        refreshQueue.forEach(({ resolve }) => resolve(newAccess))
        refreshQueue = []

        original.headers.Authorization = `Bearer ${newAccess}`
        return api(original)
      } catch {
        refreshQueue.forEach(({ reject }) => reject(error))
        refreshQueue = []
        const { useAuthStore } = await import('../store/authStore')
        useAuthStore.getState().clearSession()
        window.location.href = '/login'
      } finally {
        isRefreshing = false
      }
    }

    // Extract error message from backend envelope
    const message =
      error.response?.data?.error?.message ||
      error.response?.data?.detail ||
      error.message ||
      'Something went wrong'

    // Don't toast 401s — handled above
    if (error.response?.status !== 401) {
      toast.error(message)
    }

    return Promise.reject(error)
  }
)

export default api
