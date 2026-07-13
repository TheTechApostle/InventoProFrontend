import { create } from 'zustand'
import { persist } from 'zustand/middleware'

function decodeJwt(token) {
  try {
    const payload = token.split('.')[1]
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      tenant: null,
      permissions: [],
      role: null,

      isLoggedIn: () => !!get().accessToken && !!get().tenant,

      hasPermission: (code) => get().permissions.includes(code),

      saveSession: ({ access, refresh, user, tenant }) => {
        const decoded = decodeJwt(access) || {}
        set({
          accessToken: access,
          refreshToken: refresh,
          user: { ...user, role: decoded.role },
          tenant,
          permissions: decoded.permissions || [],
          role: decoded.role,
        })
      },

      updateAccessToken: (access) => {
        const decoded = decodeJwt(access) || {}
        set({
          accessToken: access,
          permissions: decoded.permissions || [],
          role: decoded.role,
        })
      },

      clearSession: () => set({
        accessToken: null,
        refreshToken: null,
        user: null,
        tenant: null,
        permissions: [],
        role: null,
      }),
    }),
    {
      name: 'inventopro-auth',
      partialize: (s) => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        user: s.user,
        tenant: s.tenant,
        permissions: s.permissions,
        role: s.role,
      }),
    }
  )
)
