import axios from 'axios';

const API_BASE = '/';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // send cookies (refresh token)
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor — attach access token ──────
api.interceptors.request.use((config) => {
  // Only access DOM-based state if in browser
  const stored = window.__zync_access_token;
  if (stored) {
    config.headers.Authorization = `Bearer ${stored}`;
  }
  return config;
},
(error) => Promise.reject(error)
);

// ── Response Interceptor: Silent Refresh ─────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // 401 means expired — try refresh if not already retrying
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const { data } = await axios.post('/auth/refresh', {}, { withCredentials: true });
        const newToken = data.data.accessToken;

        // Save new token and retry
        window.__zync_access_token = newToken;
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed (cookie expired or invalid) — logout
        window.__zync_access_token = null;
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
