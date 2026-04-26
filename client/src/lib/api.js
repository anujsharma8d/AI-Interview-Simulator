import axios from 'axios'

// Base axios instance
const api = axios.create({
  // In production, use VITE_API_URL from environment
  // In development, use /api proxy (see vite.config.js)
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
        ? 'Cannot reach the backend. Please check your connection.'
        : 'Something went wrong')
    return Promise.reject(new Error(message))
  }
)

export default api
