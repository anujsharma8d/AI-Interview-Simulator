import axios from 'axios'

// Base axios instance — all requests go through /api proxy
const api = axios.create({
  // In dev, Vite proxies /api -> server (see vite.config.js).
  // If you deploy client+server separately, set VITE_API_URL (e.g. http://localhost:8000/api).
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach stored token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Global response error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Network errors (server down / wrong port / CORS) won't have error.response
    const message =
      error.response?.data?.message ||
      (error.code === 'ERR_NETWORK'
        ? 'Cannot reach the backend. Start the server on http://localhost:8000 (or set VITE_API_URL).'
        : 'Something went wrong')
    return Promise.reject(new Error(message))
  }
)

export default api
