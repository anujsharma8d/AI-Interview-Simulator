import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import LoadingSpinner from '../components/LoadingSpinner'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { ArrowRight, Briefcase, Zap, Brain, Code2, Database, Server, GitBranch, Users } from 'lucide-react'
import clsx from 'clsx'

const roles = [
  { id: 'Frontend Developer', label: 'Frontend Developer', icon: Code2, desc: 'React, CSS, JS, performance' },
  { id: 'Backend Developer', label: 'Backend Developer', icon: Server, desc: 'APIs, databases, architecture' },
  { id: 'Full Stack Developer', label: 'Full Stack', icon: GitBranch, desc: 'End-to-end development' },
  { id: 'Data Science', label: 'Data Science', icon: Database, desc: 'Python, ML, statistics' },
  { id: 'Machine Learning', label: 'Machine Learning', icon: Brain, desc: 'Models, training, deployment' },
  { id: 'DevOps', label: 'DevOps', icon: Zap, desc: 'CI/CD, cloud, infrastructure' },
  { id: 'System Design', label: 'System Design', icon: Briefcase, desc: 'Scalability, architecture' },
  { id: 'Behavioral', label: 'Behavioral', icon: Users, desc: 'Soft skills, STAR method' },
]

const difficulties = [
  { id: 'Easy', label: 'Easy', color: 'emerald', desc: 'Fundamentals & basics' },
  { id: 'Medium', label: 'Medium', color: 'yellow', desc: 'Applied knowledge' },
  { id: 'Hard', label: 'Hard', color: 'red', desc: 'Expert-level depth' },
]

const modes = [
  { id: 'Technical', label: 'Technical', desc: 'Coding & concepts' },
  { id: 'Behavioral', label: 'Behavioral', desc: 'Soft skills & STAR' },
  { id: 'Mixed', label: 'Mixed', desc: 'Both combined' },
]

const questionCounts = [3, 5, 7, 10]

export default function InterviewSetup() {
  const navigate = useNavigate()
  const [selectedRole, setSelectedRole] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('Medium')
  const [selectedMode, setSelectedMode] = useState('Technical')
  const [questionCount, setQuestionCount] = useState(5)
  const [loading, setLoading] = useState(false)

  const handleStart = async () => {
    if (!selectedRole) {
      toast.error('Please select a role')
      return
    }
    setLoading(true)
    try {
      const { data } = await api.post('/interview/start', {
        role: selectedRole,
        difficulty: selectedDifficulty,
        mode: selectedMode,
        totalQuestions: questionCount,
      })
      navigate(`/interview/${data.interviewId}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10 animate-slide-up">
          <h1 className="text-3xl font-bold text-white mb-2">Set up your interview</h1>
          <p className="text-gray-400">Customize your practice session to match your goals.</p>
        </div>

        <div className="space-y-8 animate-slide-up">
          {/* Role selection */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">
              1. Choose a role <span className="text-red-400">*</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {roles.map(({ id, label, icon: Icon, desc }) => (
                <button
                  key={id}
                  onClick={() => setSelectedRole(id)}
                  className={clsx(
                    'p-4 rounded-xl border text-left transition-all duration-200 group',
                    selectedRole === id
                      ? 'border-brand-500 bg-brand-600/10 text-white'
                      : 'border-gray-700 bg-gray-900 text-gray-400 hover:border-gray-600 hover:text-gray-200'
                  )}
                >
                  <Icon className={clsx('w-5 h-5 mb-2', selectedRole === id ? 'text-brand-400' : 'text-gray-500 group-hover:text-gray-400')} />
                  <div className="font-medium text-sm">{label}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">2. Select difficulty</h2>
            <div className="flex flex-wrap gap-3">
              {difficulties.map(({ id, label, color, desc }) => (
                <button
                  key={id}
                  onClick={() => setSelectedDifficulty(id)}
                  className={clsx(
                    'px-5 py-3 rounded-xl border text-sm font-medium transition-all duration-200',
                    selectedDifficulty === id
                      ? color === 'emerald' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                        : color === 'yellow' ? 'border-yellow-500 bg-yellow-500/10 text-yellow-400'
                        : 'border-red-500 bg-red-500/10 text-red-400'
                      : 'border-gray-700 bg-gray-900 text-gray-400 hover:border-gray-600'
                  )}
                >
                  <div>{label}</div>
                  <div className="text-xs opacity-70 mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Mode */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">3. Interview mode</h2>
            <div className="flex flex-wrap gap-3">
              {modes.map(({ id, label, desc }) => (
                <button
                  key={id}
                  onClick={() => setSelectedMode(id)}
                  className={clsx(
                    'px-5 py-3 rounded-xl border text-sm font-medium transition-all duration-200',
                    selectedMode === id
                      ? 'border-brand-500 bg-brand-600/10 text-brand-400'
                      : 'border-gray-700 bg-gray-900 text-gray-400 hover:border-gray-600'
                  )}
                >
                  <div>{label}</div>
                  <div className="text-xs opacity-70 mt-0.5">{desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Question count */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">4. Number of questions</h2>
            <div className="flex gap-3">
              {questionCounts.map((count) => (
                <button
                  key={count}
                  onClick={() => setQuestionCount(count)}
                  className={clsx(
                    'w-14 h-14 rounded-xl border text-sm font-bold transition-all duration-200',
                    questionCount === count
                      ? 'border-brand-500 bg-brand-600/10 text-brand-400'
                      : 'border-gray-700 bg-gray-900 text-gray-400 hover:border-gray-600'
                  )}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          {/* Summary & Start */}
          <div className="card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-400 mb-1">Ready to start</p>
              <p className="text-white font-medium">
                {selectedRole || 'No role selected'} · {selectedDifficulty} · {selectedMode} · {questionCount} questions
              </p>
            </div>
            <button
              onClick={handleStart}
              disabled={loading || !selectedRole}
              className="btn-primary px-8 py-3 text-base whitespace-nowrap"
            >
              {loading ? <LoadingSpinner size="sm" /> : <>Start Interview <ArrowRight className="w-5 h-5" /></>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
