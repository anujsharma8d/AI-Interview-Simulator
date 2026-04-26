import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import {
  Brain, Zap, BarChart2, MessageSquare, CheckCircle,
  ArrowRight, Star, Shield, Clock
} from 'lucide-react'

const features = [
  {
    icon: Brain,
    title: 'AI-Powered Questions',
    desc: 'GPT-4 generates role-specific questions tailored to your chosen difficulty and domain.',
  },
  {
    icon: MessageSquare,
    title: 'Instant Feedback',
    desc: 'Get detailed scores, strengths, weaknesses, and model answers after every response.',
  },
  {
    icon: BarChart2,
    title: 'Progress Tracking',
    desc: 'Visualize your improvement over time with charts and performance analytics.',
  },
  {
    icon: Zap,
    title: 'Voice Input',
    desc: 'Answer questions hands-free using your browser\'s built-in speech recognition.',
  },
  {
    icon: Shield,
    title: 'Multiple Roles',
    desc: 'Practice for Frontend, Backend, Data Science, DevOps, System Design, and more.',
  },
  {
    icon: Clock,
    title: 'Flexible Difficulty',
    desc: 'Choose Easy, Medium, or Hard to match your current skill level and goals.',
  },
]

const roles = [
  'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Data Science', 'Machine Learning', 'DevOps', 'System Design', 'Behavioral',
]

export default function Home() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-600/10 border border-brand-600/20 text-brand-400 text-sm font-medium mb-8 animate-fade-in">
            <Star className="w-3.5 h-3.5" />
            AI-Powered Interview Practice
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6 animate-slide-up">
            Ace your next
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-purple-400">
              tech interview
            </span>
          </h1>

          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10 animate-slide-up">
            Practice with an AI interviewer that asks real questions, evaluates your answers,
            and gives you actionable feedback — just like the real thing.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up">
            {user ? (
              <Link to="/setup" className="btn-primary text-base px-8 py-3.5">
                Start Practicing <ArrowRight className="w-5 h-5" />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary text-base px-8 py-3.5">
                  Get started free <ArrowRight className="w-5 h-5" />
                </Link>
                <Link to="/login" className="btn-secondary text-base px-8 py-3.5">
                  Sign in
                </Link>
              </>
            )}
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap items-center justify-center gap-8 mt-16 text-center">
            {[
              { value: '8+', label: 'Job Roles' },
              { value: '3', label: 'Difficulty Levels' },
              { value: 'GPT-4', label: 'Powered By' },
              { value: '∞', label: 'Practice Sessions' },
            ].map(({ value, label }) => (
              <div key={label}>
                <div className="text-3xl font-bold text-white">{value}</div>
                <div className="text-sm text-gray-500 mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <p className="text-center text-sm text-gray-500 font-medium uppercase tracking-widest mb-6">
          Supported Roles
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {roles.map((role) => (
            <span
              key={role}
              className="px-4 py-2 rounded-full bg-gray-800 border border-gray-700 text-gray-300 text-sm font-medium hover:border-brand-500 hover:text-brand-400 transition-colors cursor-default"
            >
              {role}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Everything you need to prepare
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto">
            A complete interview prep platform built for developers who want to level up fast.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="card p-6 hover:border-gray-700 transition-colors group"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-600/10 border border-brand-600/20 flex items-center justify-center mb-4 group-hover:bg-brand-600/20 transition-colors">
                <Icon className="w-5 h-5 text-brand-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">{title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">How it works</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { step: '01', title: 'Choose your role', desc: 'Select the job role and difficulty level you want to practice.' },
            { step: '02', title: 'Answer questions', desc: 'The AI asks you questions one by one. Type or speak your answers.' },
            { step: '03', title: 'Get feedback', desc: 'Receive instant scores, strengths, weaknesses, and model answers.' },
            { step: '04', title: 'Track progress', desc: 'Review your history and watch your scores improve over time.' },
          ].map(({ step, title, desc }) => (
            <div key={step} className="relative">
              <div className="card p-6 h-full">
                <div className="text-4xl font-black text-brand-600/30 mb-3">{step}</div>
                <h3 className="font-semibold text-white mb-2">{title}</h3>
                <p className="text-gray-400 text-sm">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="card p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-600/10 to-purple-600/5 pointer-events-none" />
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 relative">
            Ready to start practicing?
          </h2>
          <p className="text-gray-400 mb-8 relative">
            Join thousands of developers preparing for their dream job.
          </p>
          {user ? (
            <Link to="/setup" className="btn-primary text-base px-8 py-3.5 relative">
              Start Interview <ArrowRight className="w-5 h-5" />
            </Link>
          ) : (
            <Link to="/register" className="btn-primary text-base px-8 py-3.5 relative">
              Create free account <ArrowRight className="w-5 h-5" />
            </Link>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8 text-center text-gray-600 text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Brain className="w-4 h-4 text-brand-600" />
          <span className="font-semibold text-gray-400">InterviewAI</span>
        </div>
        <p>Built with React, Node.js, and OpenAI GPT-4</p>
      </footer>
    </div>
  )
}
