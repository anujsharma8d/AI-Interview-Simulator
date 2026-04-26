import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import Navbar from '../components/Navbar'
import LoadingSpinner from '../components/LoadingSpinner'
import ScoreBadge from '../components/ScoreBadge'
import FaceAnalysisResults from '../components/FaceAnalysisResults'
import {
  Trophy, CheckCircle, XCircle, Lightbulb, TrendingUp,
  RotateCcw, LayoutDashboard, ChevronDown, ChevronUp, Brain, Camera, Eye
} from 'lucide-react'
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import clsx from 'clsx'

export default function Results() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [interview, setInterview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expandedQ, setExpandedQ] = useState(null)

  useEffect(() => {
    api.get(`/interview/${id}`)
      .then(({ data }) => setInterview(data.interview))
      .catch((err) => {
        if (err.message?.includes('not found')) navigate('/dashboard')
        else console.error(err)
      })
      .finally(() => setLoading(false))
  }, [id, navigate])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!interview) return null

  const avg = interview.summary?.averageScore || 0
  const scoreColor = avg >= 8 ? '#10b981' : avg >= 6 ? '#6366f1' : avg >= 4 ? '#eab308' : '#ef4444'

  const chartData = [{ value: avg * 10, fill: scoreColor }]

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="text-center mb-10 animate-slide-up">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-600/10 border border-brand-600/20 text-brand-400 text-sm font-medium mb-4">
            <Trophy className="w-4 h-4" />
            Interview Complete
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">Your Results</h1>
          <p className="text-gray-400">
            {interview.role} · {interview.difficulty} · {interview.mode}
          </p>
        </div>

        {/* Score overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-slide-up">
          {/* Radial score */}
          <div className="card p-6 flex flex-col items-center justify-center">
            <div className="w-36 h-36">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%" cy="50%"
                  innerRadius="70%" outerRadius="100%"
                  barSize={10}
                  data={chartData}
                  startAngle={90} endAngle={-270}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                  <RadialBar background={{ fill: '#1f2937' }} dataKey="value" cornerRadius={10} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center -mt-2">
              <div className="text-4xl font-black text-white">{avg.toFixed(1)}</div>
              <div className="text-sm text-gray-500">out of 10</div>
            </div>
          </div>

          {/* Stats */}
          <div className="md:col-span-2 card p-6">
            <h2 className="font-semibold text-white mb-4">Session Summary</h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              {[
                { label: 'Questions', value: interview.questionsAnswered },
                { label: 'Duration', value: interview.duration ? `${Math.floor(interview.duration / 60)}m ${interview.duration % 60}s` : '—' },
                { label: 'Best Score', value: `${Math.max(...(interview.qaHistory?.map(q => q.feedback?.score || 0) || [0])).toFixed(1)}/10` },
                { label: 'Difficulty', value: interview.difficulty },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-800 rounded-xl p-3">
                  <div className="text-xs text-gray-500 mb-1">{label}</div>
                  <div className="font-semibold text-white">{value}</div>
                </div>
              ))}
            </div>

            {/* Overall feedback */}
            {interview.summary?.overallFeedback && (
              <div className="bg-brand-600/5 border border-brand-600/20 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-brand-400 text-xs font-semibold mb-1">
                  <Brain className="w-3.5 h-3.5" /> AI Summary
                </div>
                <p className="text-sm text-gray-300">{interview.summary.overallFeedback}</p>
              </div>
            )}
          </div>
        </div>

        {/* Strengths & Weaknesses */}
        {(interview.summary?.topStrengths?.length > 0 || interview.summary?.topWeaknesses?.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 animate-slide-up">
            {interview.summary?.topStrengths?.length > 0 && (
              <div className="card p-5">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-3">
                  <CheckCircle className="w-4 h-4" /> Top Strengths
                </div>
                <ul className="space-y-2">
                  {interview.summary.topStrengths.map((s, i) => (
                    <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                      <span className="text-emerald-500 mt-0.5">•</span> {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {interview.summary?.topWeaknesses?.length > 0 && (
              <div className="card p-5">
                <div className="flex items-center gap-2 text-red-400 font-semibold mb-3">
                  <XCircle className="w-4 h-4" /> Areas to Improve
                </div>
                <ul className="space-y-2">
                  {interview.summary.topWeaknesses.map((w, i) => (
                    <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                      <span className="text-red-500 mt-0.5">•</span> {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Face Analysis Summary */}
        {interview.summary?.faceAnalysisSummary && (
          <div className="mb-8 animate-slide-up">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Non-Verbal Communication Summary
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="card p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">
                  {interview.summary.faceAnalysisSummary.averageEyeContact}%
                </div>
                <div className="text-xs text-gray-400">Eye Contact</div>
              </div>
              <div className="card p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">
                  {interview.summary.faceAnalysisSummary.averageConfidence}%
                </div>
                <div className="text-xs text-gray-400">Confidence</div>
              </div>
              <div className="card p-4 text-center">
                <div className="text-2xl font-bold text-white mb-1">
                  {interview.summary.faceAnalysisSummary.averageFaceDetection}%
                </div>
                <div className="text-xs text-gray-400">Camera Presence</div>
              </div>
              <div className="card p-4 text-center">
                <div className="text-lg font-bold text-white mb-1 capitalize">
                  {interview.summary.faceAnalysisSummary.mostCommonExpression}
                </div>
                <div className="text-xs text-gray-400">Dominant Expression</div>
              </div>
            </div>
            <div className="mt-4 text-center text-sm text-gray-400">
              Face analysis data available for {interview.summary.faceAnalysisSummary.totalQuestionsWithFaceData} out of {interview.questionsAnswered} questions
            </div>
          </div>
        )}

        {/* Per-question breakdown */}
        <div className="mb-8 animate-slide-up">
          <h2 className="text-lg font-semibold text-white mb-4">Question Breakdown</h2>
          <div className="space-y-3">
            {interview.qaHistory?.map((qa, idx) => (
              <div key={idx} className="card overflow-hidden">
                <button
                  onClick={() => setExpandedQ(expandedQ === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 font-medium w-6">Q{qa.questionNumber}</span>
                    <span className="text-sm text-gray-200 line-clamp-1">{qa.question}</span>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                    <ScoreBadge score={qa.feedback?.score || 0} />
                    {expandedQ === idx
                      ? <ChevronUp className="w-4 h-4 text-gray-500" />
                      : <ChevronDown className="w-4 h-4 text-gray-500" />
                    }
                  </div>
                </button>

                {expandedQ === idx && (
                  <div className="border-t border-gray-800 p-4 space-y-3 animate-fade-in">
                    <div>
                      <p className="text-xs text-gray-500 font-medium mb-1">Your Answer</p>
                      <p className="text-sm text-gray-300 bg-gray-800 rounded-lg p-3">
                        {qa.userAnswer || <span className="italic text-gray-500">No answer provided</span>}
                      </p>
                    </div>

                    {/* Face Analysis for this question */}
                    {qa.faceAnalysis && (
                      <div>
                        <p className="text-xs text-gray-500 font-medium mb-2">Face Analysis</p>
                        <FaceAnalysisResults results={qa.faceAnalysis} />
                      </div>
                    )}

                    {qa.feedback?.improvement && (
                      <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-3">
                        <div className="flex items-center gap-1.5 text-yellow-400 text-xs font-semibold mb-1">
                          <TrendingUp className="w-3 h-3" /> Improvement
                        </div>
                        <p className="text-sm text-gray-300">{qa.feedback.improvement}</p>
                      </div>
                    )}

                    {qa.feedback?.correct_answer && (
                      <div className="bg-brand-600/5 border border-brand-600/20 rounded-lg p-3">
                        <div className="flex items-center gap-1.5 text-brand-400 text-xs font-semibold mb-1">
                          <Lightbulb className="w-3 h-3" /> Model Answer
                        </div>
                        <p className="text-sm text-gray-300">{qa.feedback.correct_answer}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 animate-slide-up">
          <Link to="/setup" className="btn-primary flex-1 justify-center py-3">
            <RotateCcw className="w-4 h-4" /> Practice Again
          </Link>
          <Link to="/dashboard" className="btn-secondary flex-1 justify-center py-3">
            <LayoutDashboard className="w-4 h-4" /> View Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
