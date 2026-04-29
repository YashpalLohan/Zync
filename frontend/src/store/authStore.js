import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      user:        null,
      accessToken: null,

      setAuth: ({ user, accessToken }) => {
        // Also expose token on window for Axios interceptor
        window.__zync_access_token = accessToken;
        set({ user, accessToken });
      },

      updateToken: (accessToken) => {
        window.__zync_access_token = accessToken;
        set({ accessToken });
      },

      logout: () => {
        window.__zync_access_token = null;
        set({ user: null, accessToken: null });
      },
    }),
    {
      name: 'zync-auth',
      // Only persist user — access token is refreshed on load
      partialize: (state) => ({ user: state.user }),
      onRehydrateStorage: () => (state) => {
        // On page reload, access token is gone (not persisted),
        // the silent refresh interceptor will handle re-issuing it.
        if (state) {
          window.__zync_access_token = null;
        }
      },
    }
  )
);

export default useAuthStore;
