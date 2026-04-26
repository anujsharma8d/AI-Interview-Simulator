import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  // On mount, verify stored token and restore user session
  useEffect(() => {
    const AUTH_VERSION  = 'v2_otp'
    const storedVersion = localStorage.getItem('auth_version')

    // Version mismatch → wipe old pre-OTP token and force re-login
    if (storedVersion !== AUTH_VERSION) {
      localStorage.removeItem('token')
      localStorage.setItem('auth_version', AUTH_VERSION)
      setLoading(false)
      return
    }

    const token = localStorage.getItem('token')
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      api.get('/auth/me')
        .then(({ data }) => setUser(data.user))
        .catch(() => {
          localStorage.removeItem('token')
          delete api.defaults.headers.common['Authorization']
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  /**
   * Step 1 of registration — creates unverified user, sends OTP.
   * Returns { otpRequired: true, purpose: 'register', email }
   */
  const register = useCallback(async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password })
    return data // no token yet — caller shows OTP step
  }, [])

  /**
   * Step 1 of login — verifies credentials, sends OTP.
   * Returns { otpRequired: true, purpose: 'login', email }
   */
  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    return data // no token yet — caller shows OTP step
  }, [])

  /**
   * Step 2 — verify OTP for both register and login.
   * purpose: 'register' | 'login'
   */
  const verifyOtp = useCallback(async (email, otp, purpose = 'login') => {
    const { data } = await api.post('/auth/verify-otp', { email, otp, purpose })
    localStorage.setItem('token', data.token)
    localStorage.setItem('auth_version', 'v2_otp')
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
    setUser(data.user)
    return data
  }, [])

  /**
   * Resend OTP to the given email.
   */
  const resendOtp = useCallback(async (email) => {
    const { data } = await api.post('/auth/resend-otp', { email })
    return data
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('auth_version')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, verifyOtp, resendOtp, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
