import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Brain, Eye, EyeOff, Mail, ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import clsx from 'clsx'

const OTP_LENGTH = 6
const RESEND_COOLDOWN = 60 // seconds

export default function Login() {
  const { login, verifyOtp, resendOtp } = useAuth()
  const navigate = useNavigate()

  // ── Step 1: credentials ──────────────────────────────────────────────────
  const [form, setForm]               = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loadingCreds, setLoadingCreds] = useState(false)

  // ── Step 2: OTP ──────────────────────────────────────────────────────────
  const [step, setStep]               = useState('credentials') // 'credentials' | 'otp'
  const [otpEmail, setOtpEmail]       = useState('')
  const [otp, setOtp]                 = useState(Array(OTP_LENGTH).fill(''))
  const [loadingOtp, setLoadingOtp]   = useState(false)
  const [cooldown, setCooldown]       = useState(0)
  const [loadingResend, setLoadingResend] = useState(false)

  const inputRefs = useRef([])
  const timerRef  = useRef(null)

  // Start cooldown timer when OTP step is shown
  useEffect(() => {
    if (step === 'otp') startCooldown()
    return () => clearInterval(timerRef.current)
  }, [step])

  const startCooldown = () => {
    setCooldown(RESEND_COOLDOWN)
    clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) { clearInterval(timerRef.current); return 0 }
        return c - 1
      })
    }, 1000)
  }

  // ── Credentials submit ───────────────────────────────────────────────────
  const handleCredentialsSubmit = async (e) => {
    e.preventDefault()
    setLoadingCreds(true)
    try {
      const data = await login(form.email, form.password)
      setOtpEmail(data.email)
      setStep('otp')
      toast.success('OTP sent to your email!')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoadingCreds(false)
    }
  }

  // ── OTP input handlers ───────────────────────────────────────────────────
  const handleOtpChange = (index, value) => {
    // Only allow digits
    if (!/^\d*$/.test(value)) return

    const newOtp = [...otp]

    if (value.length > 1) {
      // Handle paste: distribute digits across boxes
      const digits = value.replace(/\D/g, '').slice(0, OTP_LENGTH - index)
      digits.split('').forEach((d, i) => {
        if (index + i < OTP_LENGTH) newOtp[index + i] = d
      })
      setOtp(newOtp)
      const nextIndex = Math.min(index + digits.length, OTP_LENGTH - 1)
      inputRefs.current[nextIndex]?.focus()
      return
    }

    newOtp[index] = value
    setOtp(newOtp)

    // Auto-advance to next box
    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (otp[index]) {
        // Clear current box
        const newOtp = [...otp]
        newOtp[index] = ''
        setOtp(newOtp)
      } else if (index > 0) {
        // Move to previous box
        inputRefs.current[index - 1]?.focus()
      }
    }
    if (e.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus()
  }

  // Auto-submit when all 6 digits are filled
  useEffect(() => {
    if (step === 'otp' && otp.every((d) => d !== '')) {
      handleOtpSubmit()
    }
  }, [otp])

  const handleOtpSubmit = async (e) => {
    e?.preventDefault()
    const code = otp.join('')
    if (code.length < OTP_LENGTH) {
      toast.error('Please enter the complete 6-digit OTP')
      return
    }
    setLoadingOtp(true)
    try {
      await verifyOtp(otpEmail, code)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.message)
      // Clear OTP boxes on error
      setOtp(Array(OTP_LENGTH).fill(''))
      inputRefs.current[0]?.focus()
    } finally {
      setLoadingOtp(false)
    }
  }

  const handleResend = async () => {
    if (cooldown > 0 || loadingResend) return
    setLoadingResend(true)
    try {
      await resendOtp(otpEmail)
      toast.success('New OTP sent!')
      setOtp(Array(OTP_LENGTH).fill(''))
      inputRefs.current[0]?.focus()
      startCooldown()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoadingResend(false)
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center group-hover:bg-brand-500 transition-colors">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl text-white">InterviewAI</span>
          </Link>
        </div>

        {/* ── Step 1: Credentials ── */}
        {step === 'credentials' && (
          <div className="card p-8">
            <h1 className="text-2xl font-bold text-white mb-1">Welcome back</h1>
            <p className="text-gray-400 text-sm mb-8">Sign in to continue practicing</p>

            <form onSubmit={handleCredentialsSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="label">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="password" className="label">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
                    className="input pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingCreds}
                className="btn-primary w-full py-3"
              >
                {loadingCreds ? <LoadingSpinner size="sm" /> : 'Continue'}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-6">
              Don't have an account?{' '}
              <Link to="/register" className="text-brand-400 hover:text-brand-300 font-medium">
                Create one
              </Link>
            </p>
          </div>
        )}

        {/* ── Step 2: OTP ── */}
        {step === 'otp' && (
          <div className="card p-8">
            {/* Back button */}
            <button
              onClick={() => { setStep('credentials'); setOtp(Array(OTP_LENGTH).fill('')) }}
              className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 text-sm mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            {/* Icon */}
            <div className="w-14 h-14 rounded-2xl bg-brand-600/10 border border-brand-600/20 flex items-center justify-center mb-5">
              <ShieldCheck className="w-7 h-7 text-brand-400" />
            </div>

            <h1 className="text-2xl font-bold text-white mb-1">Check your email</h1>
            <p className="text-gray-400 text-sm mb-2">
              We sent a 6-digit code to
            </p>
            <div className="flex items-center gap-2 mb-8">
              <Mail className="w-4 h-4 text-brand-400 flex-shrink-0" />
              <span className="text-brand-300 font-medium text-sm">{otpEmail}</span>
            </div>

            <form onSubmit={handleOtpSubmit} className="space-y-6">
              {/* OTP boxes */}
              <div>
                <label className="label mb-3">Enter OTP</label>
                <div className="flex gap-2 justify-between">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (inputRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={6} // allow paste of full code
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onFocus={(e) => e.target.select()}
                      className={clsx(
                        'w-12 h-14 text-center text-xl font-bold rounded-xl border bg-gray-900 text-white',
                        'focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all',
                        digit
                          ? 'border-brand-500 bg-brand-600/10'
                          : 'border-gray-700 hover:border-gray-600'
                      )}
                      aria-label={`OTP digit ${index + 1}`}
                      autoFocus={index === 0}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingOtp || otp.some((d) => d === '')}
                className="btn-primary w-full py-3"
              >
                {loadingOtp ? <LoadingSpinner size="sm" /> : 'Verify & Sign in'}
              </button>
            </form>

            {/* Resend */}
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500 mb-2">Didn't receive the code?</p>
              <button
                onClick={handleResend}
                disabled={cooldown > 0 || loadingResend}
                className={clsx(
                  'inline-flex items-center gap-1.5 text-sm font-medium transition-colors',
                  cooldown > 0 || loadingResend
                    ? 'text-gray-600 cursor-not-allowed'
                    : 'text-brand-400 hover:text-brand-300'
                )}
              >
                {loadingResend
                  ? <><LoadingSpinner size="sm" /> Sending...</>
                  : cooldown > 0
                    ? <><RefreshCw className="w-3.5 h-3.5" /> Resend in {cooldown}s</>
                    : <><RefreshCw className="w-3.5 h-3.5" /> Resend OTP</>
                }
              </button>
            </div>

            <p className="text-center text-xs text-gray-600 mt-4">
              Code expires in 10 minutes
            </p>
          </div>
        )}

        <p className="text-center text-xs text-gray-600 mt-4">
          Demo: register a new account to get started
        </p>
      </div>
    </div>
  )
}
