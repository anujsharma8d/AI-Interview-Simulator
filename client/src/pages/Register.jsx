import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Brain, Eye, EyeOff, CheckCircle, Mail, ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import clsx from 'clsx'

const OTP_LENGTH     = 6
const RESEND_COOLDOWN = 60

const perks = [
  'Unlimited practice interviews',
  'AI-powered instant feedback',
  'Progress tracking & analytics',
  'Leaderboard rankings',
]

export default function Register() {
  const { register, verifyOtp, resendOtp } = useAuth()
  const navigate = useNavigate()

  // ── Step 1: form ─────────────────────────────────────────────────────────
  const [form, setForm]               = useState({ name: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loadingForm, setLoadingForm]   = useState(false)

  // ── Step 2: OTP ──────────────────────────────────────────────────────────
  const [step, setStep]               = useState('form') // 'form' | 'otp'
  const [otpEmail, setOtpEmail]       = useState('')
  const [otp, setOtp]                 = useState(Array(OTP_LENGTH).fill(''))
  const [loadingOtp, setLoadingOtp]   = useState(false)
  const [cooldown, setCooldown]       = useState(0)
  const [loadingResend, setLoadingResend] = useState(false)

  const inputRefs = useRef([])
  const timerRef  = useRef(null)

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

  // ── Form submit ──────────────────────────────────────────────────────────
  const handleFormSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setLoadingForm(true)
    try {
      const data = await register(form.name, form.email, form.password)
      setOtpEmail(data.email)
      setStep('otp')
      toast.success('OTP sent! Check your email.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoadingForm(false)
    }
  }

  // ── OTP input handlers ───────────────────────────────────────────────────
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return
    const newOtp = [...otp]

    if (value.length > 1) {
      const digits = value.replace(/\D/g, '').slice(0, OTP_LENGTH - index)
      digits.split('').forEach((d, i) => {
        if (index + i < OTP_LENGTH) newOtp[index + i] = d
      })
      setOtp(newOtp)
      inputRefs.current[Math.min(index + digits.length, OTP_LENGTH - 1)]?.focus()
      return
    }

    newOtp[index] = value
    setOtp(newOtp)
    if (value && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus()
  }

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (otp[index]) {
        const newOtp = [...otp]; newOtp[index] = ''; setOtp(newOtp)
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus()
      }
    }
    if (e.key === 'ArrowLeft'  && index > 0)             inputRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus()
  }

  // Auto-submit when all digits filled
  useEffect(() => {
    if (step === 'otp' && otp.every((d) => d !== '')) handleOtpSubmit()
  }, [otp])

  const handleOtpSubmit = async (e) => {
    e?.preventDefault()
    const code = otp.join('')
    if (code.length < OTP_LENGTH) { toast.error('Please enter the complete 6-digit OTP'); return }
    setLoadingOtp(true)
    try {
      await verifyOtp(otpEmail, code, 'register')
      toast.success('Account verified! Welcome to InterviewAI 🎉')
      navigate('/setup')
    } catch (err) {
      toast.error(err.message)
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
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-4xl relative animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center group-hover:bg-brand-500 transition-colors">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl text-white">InterviewAI</span>
          </Link>
        </div>

        {/* ── Step 1: Registration form ── */}
        {step === 'form' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 card overflow-hidden">
            {/* Left panel */}
            <div className="bg-gradient-to-br from-brand-600/20 to-purple-600/10 p-8 border-r border-gray-800 hidden md:flex flex-col justify-center">
              <h2 className="text-2xl font-bold text-white mb-2">Start practicing today</h2>
              <p className="text-gray-400 text-sm mb-8">
                Join developers who are landing their dream jobs with AI-powered interview prep.
              </p>
              <ul className="space-y-4">
                {perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-3 text-gray-300 text-sm">
                    <CheckCircle className="w-5 h-5 text-brand-400 flex-shrink-0" />
                    {perk}
                  </li>
                ))}
              </ul>
            </div>

            {/* Right panel — form */}
            <div className="p-8">
              <h1 className="text-2xl font-bold text-white mb-1">Create account</h1>
              <p className="text-gray-400 text-sm mb-8">Free forever. No credit card required.</p>

              <form onSubmit={handleFormSubmit} className="space-y-5">
                <div>
                  <label htmlFor="name" className="label">Full name</label>
                  <input
                    id="name" name="name" type="text" autoComplete="name" required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Alex Johnson"
                    className="input"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <input
                    id="email" name="email" type="email" autoComplete="email" required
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
                      id="password" name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password" required
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Min. 6 characters"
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
                  {/* Password strength */}
                  {form.password && (
                    <div className="mt-2 flex gap-1">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${
                          form.password.length >= i * 3
                            ? form.password.length >= 8 ? 'bg-emerald-500' : 'bg-yellow-500'
                            : 'bg-gray-700'
                        }`} />
                      ))}
                    </div>
                  )}
                </div>

                <button type="submit" disabled={loadingForm} className="btn-primary w-full py-3">
                  {loadingForm ? <LoadingSpinner size="sm" /> : 'Create account'}
                </button>
              </form>

              <p className="text-center text-sm text-gray-500 mt-6">
                Already have an account?{' '}
                <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        )}

        {/* ── Step 2: OTP verification ── */}
        {step === 'otp' && (
          <div className="max-w-md mx-auto card p-8">
            {/* Back */}
            <button
              onClick={() => { setStep('form'); setOtp(Array(OTP_LENGTH).fill('')) }}
              className="flex items-center gap-1.5 text-gray-400 hover:text-gray-200 text-sm mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            {/* Icon */}
            <div className="w-14 h-14 rounded-2xl bg-brand-600/10 border border-brand-600/20 flex items-center justify-center mb-5">
              <ShieldCheck className="w-7 h-7 text-brand-400" />
            </div>

            <h1 className="text-2xl font-bold text-white mb-1">Verify your email</h1>
            <p className="text-gray-400 text-sm mb-2">We sent a 6-digit code to</p>
            <div className="flex items-center gap-2 mb-8">
              <Mail className="w-4 h-4 text-brand-400 flex-shrink-0" />
              <span className="text-brand-300 font-medium text-sm">{otpEmail}</span>
            </div>

            <form onSubmit={handleOtpSubmit} className="space-y-6">
              <div>
                <label className="label mb-3">Enter OTP</label>
                <div className="flex gap-2 justify-between">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (inputRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onFocus={(e) => e.target.select()}
                      className={clsx(
                        'w-12 h-14 text-center text-xl font-bold rounded-xl border bg-gray-900 text-white',
                        'focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all',
                        digit ? 'border-brand-500 bg-brand-600/10' : 'border-gray-700 hover:border-gray-600'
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
                {loadingOtp ? <LoadingSpinner size="sm" /> : 'Verify & Create Account'}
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

            <p className="text-center text-xs text-gray-600 mt-4">Code expires in 10 minutes</p>
          </div>
        )}
      </div>
    </div>
  )
}
