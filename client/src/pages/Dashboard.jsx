import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import LoadingSpinner from '../components/LoadingSpinner'
import ScoreBadge from '../components/ScoreBadge'
import {
  BarChart2, TrendingUp, Target, Clock, Plus, ChevronRight,
  CheckCircle, XCircle, AlertCircle
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts'
import clsx from 'clsx'

const statusColors = {
  completed: 'text-emerald-400 bg-emerald-400/10',
  in_progress: 'text-yellow-400 bg-yellow-400/10',
  abandoned: 'text-gray-400 bg-gray-400/10',
}

const statusIcons = {
  completed: CheckCircle,
  in_progress: AlertCircle,
  abandoned: XCircle,
}

// Custom tooltip for recharts
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm">
        <p className="text-gray-400 text-xs mb-1">{label}</p>
        <p className="text-white font-semibold">{payload[0].value?.toFixed(1)}/10</p>
      </div>
    )
  }
  return null
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats'),
      api.get(`/dashboard/interviews?page=${page}&limit=8`),
    ])
      .then(([statsRes, interviewsRes]) => {
        setStats(statsRes.data)
        setInterviews(interviewsRes.data.interviews)
        setPagination(interviewsRes.data.pagination)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [page])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  const s = stats?.stats || {}
  const scoreTrend = stats?.scoreTrend || []
  const roleStats = stats?.roleStats || []

  // Format trend data for chart
  const trendData = scoreTrend.map((item, i) => ({
    name: `#${i + 1}`,
    score: item.overallScore,
    role: item.role,
  }))

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-slide-up">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Welcome back, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p className="text-gray-400 mt-1">Track your interview performance and progress.</p>
          </div>
          <Link to="/setup" className="btn-primary hidden sm:flex">
            <Plus className="w-4 h-4" /> New Interview
          </Link>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-slide-up">
          {[
            { label: 'Total Interviews', value: s.totalInterviews || 0, icon: BarChart2, color: 'brand' },
            { label: 'Average Score', value: s.averageScore ? `${s.averageScore.toFixed(1)}/10` : '—', icon: TrendingUp, color: 'emerald' },
            { label: 'Best Score', value: s.bestScore ? `${s.bestScore.toFixed(1)}/10` : '—', icon: Target, color: 'yellow' },
            { label: 'Questions Answered', value: s.totalQuestions || 0, icon: Clock, color: 'purple' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-5">
              <div className={clsx(
                'w-9 h-9 rounded-xl flex items-center justify-center mb-3',
                color === 'brand' ? 'bg-brand-600/10' :
                color === 'emerald' ? 'bg-emerald-500/10' :
                color === 'yellow' ? 'bg-yellow-500/10' : 'bg-purple-500/10'
              )}>
                <Icon className={clsx(
                  'w-5 h-5',
                  color === 'brand' ? 'text-brand-400' :
                  color === 'emerald' ? 'text-emerald-400' :
                  color === 'yellow' ? 'text-yellow-400' : 'text-purple-400'
                )} />
              </div>
              <div className="text-2xl font-bold text-white">{value}</div>
              <div className="text-xs text-gray-500 mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* Charts row */}
        {trendData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 animate-slide-up">
            {/* Score trend */}
            <div className="lg:col-span-2 card p-5">
              <h2 className="font-semibold text-white mb-4">Score Trend</h2>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 10]} tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone" dataKey="score"
                    stroke="#6366f1" strokeWidth={2.5}
                    dot={{ fill: '#6366f1', r: 4 }}
                    activeDot={{ r: 6, fill: '#818cf8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Role performance */}
            {roleStats.length > 0 && (
              <div className="card p-5">
                <h2 className="font-semibold text-white mb-4">By Role</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={roleStats} layout="vertical">
                    <XAxis type="number" domain={[0, 10]} tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="_id" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} width={80} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="avgScore" radius={[0, 4, 4, 0]}>
                      {roleStats.map((_, i) => (
                        <Cell key={i} fill={`hsl(${240 + i * 20}, 70%, 60%)`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {/* Interview history */}
        <div className="animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Interview History</h2>
            <Link to="/setup" className="btn-primary sm:hidden text-sm py-2">
              <Plus className="w-4 h-4" /> New
            </Link>
          </div>

          {interviews.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center mx-auto mb-4">
                <BarChart2 className="w-8 h-8 text-gray-600" />
              </div>
              <h3 className="text-white font-semibold mb-2">No interviews yet</h3>
              <p className="text-gray-500 text-sm mb-6">Start your first practice session to see results here.</p>
              <Link to="/setup" className="btn-primary">Start Interview</Link>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {interviews.map((interview) => {
                  const StatusIcon = statusIcons[interview.status] || AlertCircle
                  return (
                    <Link
                      key={interview._id}
                      to={interview.status === 'completed' ? `/results/${interview._id}` : '#'}
                      className={clsx(
                        'card p-4 flex items-center gap-4 transition-colors',
                        interview.status === 'completed' ? 'hover:border-gray-700 cursor-pointer' : 'cursor-default'
                      )}
                    >
                      <div className={clsx('p-2 rounded-lg', statusColors[interview.status])}>
                        <StatusIcon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-white text-sm">{interview.role}</span>
                          <span className="badge bg-gray-800 text-gray-400">{interview.difficulty}</span>
                          <span className="badge bg-gray-800 text-gray-400">{interview.mode}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {new Date(interview.createdAt).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric',
                          })}
                          {' · '}{interview.questionsAnswered}/{interview.totalQuestions} questions
                        </p>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        {interview.status === 'completed' && (
                          <ScoreBadge score={interview.overallScore || 0} />
                        )}
                        {interview.status === 'completed' && (
                          <ChevronRight className="w-4 h-4 text-gray-600" />
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="btn-secondary text-sm py-2 px-4 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-500">
                    Page {page} of {pagination.pages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                    disabled={page === pagination.pages}
                    className="btn-secondary text-sm py-2 px-4 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
