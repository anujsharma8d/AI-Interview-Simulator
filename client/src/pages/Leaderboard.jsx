import { useEffect, useState } from 'react'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import LoadingSpinner from '../components/LoadingSpinner'
import { Trophy, Medal, Star, TrendingUp } from 'lucide-react'
import clsx from 'clsx'

const rankStyles = [
  { bg: 'bg-yellow-500/10 border-yellow-500/30', text: 'text-yellow-400', icon: '🥇' },
  { bg: 'bg-gray-400/10 border-gray-400/30',   text: 'text-gray-300',   icon: '🥈' },
  { bg: 'bg-orange-500/10 border-orange-500/30', text: 'text-orange-400', icon: '🥉' },
]

export default function Leaderboard() {
  const { user } = useAuth()
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/leaderboard')
      .then(({ data }) => setLeaderboard(data.leaderboard))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="text-center mb-10 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-sm font-medium mb-4">
            <Trophy className="w-4 h-4" />
            Global Rankings
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">Leaderboard</h1>
          <p className="text-gray-400">Top performers ranked by average interview score.</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner size="lg" />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="card p-12 text-center">
            <Trophy className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <h3 className="text-white font-semibold mb-2">No rankings yet</h3>
            <p className="text-gray-500 text-sm">Complete interviews to appear on the leaderboard.</p>
          </div>
        ) : (
          <div className="space-y-3 animate-slide-up">
            {leaderboard.map((entry, index) => {
              const isTop3 = index < 3
              const isCurrentUser = entry.name === user?.name
              const style = rankStyles[index] || {}

              return (
                <div
                  key={entry._id || index}
                  className={clsx(
                    'card p-4 flex items-center gap-4 transition-all',
                    isTop3 && `border ${style.bg}`,
                    isCurrentUser && 'ring-2 ring-brand-500'
                  )}
                >
                  {/* Rank */}
                  <div className="w-10 text-center flex-shrink-0">
                    {isTop3 ? (
                      <span className="text-2xl">{style.icon}</span>
                    ) : (
                      <span className="text-lg font-bold text-gray-600">#{index + 1}</span>
                    )}
                  </div>

                  {/* Avatar */}
                  <div className={clsx(
                    'w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0',
                    isTop3 ? `${style.bg} border ${style.text}` : 'bg-gray-800 text-gray-400'
                  )}>
                    {entry.name?.charAt(0).toUpperCase()}
                  </div>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={clsx(
                        'font-semibold text-sm',
                        isCurrentUser ? 'text-brand-400' : 'text-white'
                      )}>
                        {entry.name}
                        {isCurrentUser && <span className="ml-1 text-xs text-brand-500">(you)</span>}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {entry.totalInterviews} interview{entry.totalInterviews !== 1 ? 's' : ''} completed
                    </p>
                  </div>

                  {/* Scores */}
                  <div className="flex items-center gap-4 flex-shrink-0 text-right">
                    <div className="hidden sm:block">
                      <div className="text-xs text-gray-500 mb-0.5">Best</div>
                      <div className="text-sm font-medium text-gray-300">{entry.bestScore}/10</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-0.5">Avg</div>
                      <div className={clsx(
                        'text-lg font-bold',
                        isTop3 ? style.text : 'text-white'
                      )}>
                        {entry.averageScore}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Info note */}
        <p className="text-center text-xs text-gray-600 mt-8">
          Rankings update after each completed interview. Minimum 1 interview required.
        </p>
      </div>
    </div>
  )
}
