import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import ScoreBadge from '../components/ScoreBadge'
import WebcamAnalysis from '../components/WebcamAnalysis'
import FaceAnalysisResults from '../components/FaceAnalysisResults'
import {
  Send, Mic, MicOff, ChevronRight, CheckCircle, XCircle,
  Lightbulb, TrendingUp, AlertCircle, Brain, Clock, Camera
} from 'lucide-react'
import clsx from 'clsx'

// Interview states
const STATE = {
  LOADING: 'loading',       // Fetching question
  ANSWERING: 'answering',   // User typing/speaking
  EVALUATING: 'evaluating', // Waiting for AI feedback
  FEEDBACK: 'feedback',     // Showing feedback
  COMPLETE: 'complete',     // All questions done
}

export default function InterviewScreen() {
  const { id: interviewId } = useParams()
  const navigate = useNavigate()

  const [state, setState] = useState(STATE.LOADING)
  const [question, setQuestion] = useState('')
  const [questionNumber, setQuestionNumber] = useState(1)
  const [totalQuestions, setTotalQuestions] = useState(5)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [history, setHistory] = useState([]) // All Q&A pairs shown in chat
  const [isListening, setIsListening] = useState(false)
  const [elapsed, setElapsed] = useState(0) // Timer in seconds
  const [currentQA, setCurrentQA] = useState(null) // Current question-answer pair
  const [isInterviewComplete, setIsInterviewComplete] = useState(false)
  const [faceAnalysisResults, setFaceAnalysisResults] = useState(null) // Face analysis results for current answer
  const [showWebcam, setShowWebcam] = useState(true) // Toggle webcam visibility

  const textareaRef = useRef(null)
  const chatEndRef = useRef(null)
  const recognitionRef = useRef(null)
  const timerRef = useRef(null)
  const didInitRef = useRef(false)
  const isFetchingQuestionRef = useRef(false)

  // Auto-scroll chat to bottom
  const scrollToBottom = useCallback(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => { scrollToBottom() }, [history, state, scrollToBottom])

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  // Fetch first question on mount
  useEffect(() => {
    // React 18 StrictMode runs mount effects twice in dev.
    // Guard to avoid double-generating "Question 1" on the server.
    if (didInitRef.current) return
    didInitRef.current = true
    fetchQuestion()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchQuestion = async () => {
    if (isFetchingQuestionRef.current) return
    isFetchingQuestionRef.current = true
    setState(STATE.LOADING)
    try {
      const { data } = await api.post('/interview/question', { interviewId })
      setQuestion(data.question)
      setQuestionNumber(data.questionNumber)
      setTotalQuestions(data.totalQuestions)
      setAnswer('')
      setFeedback(null)
      
      // Set current Q&A pair
      setCurrentQA({
        question: data.question,
        questionNumber: data.questionNumber,
        answer: '',
        feedback: null
      })
      
      setState(STATE.ANSWERING)
      // Focus textarea after question loads
      setTimeout(() => textareaRef.current?.focus(), 100)
    } catch (err) {
      if (err.message?.includes('All questions')) {
        setState(STATE.COMPLETE)
      } else {
        toast.error(err.message || 'Failed to load question')
        setState(STATE.ANSWERING)
      }
    } finally {
      isFetchingQuestionRef.current = false
    }
  }

  const submitAnswer = async () => {
    if (state !== STATE.ANSWERING) return

    if (!answer.trim()) {
      toast.error('Please provide an answer before submitting')
      return
    }
    
    console.log('Submitting answer:', { interviewId, questionNumber, answer: answer.trim() })
    setState(STATE.EVALUATING)
    
    try {
      const { data } = await api.post('/interview/evaluate', {
        interviewId,
        questionNumber,
        answer: answer.trim(),
        faceAnalysis: faceAnalysisResults // Include face analysis in submission
      })

      console.log('Evaluation response:', data)
      setFeedback(data.feedback)
      
      // Update current Q&A pair with answer and feedback
      setCurrentQA(prev => ({
        ...prev,
        answer: answer.trim(),
        feedback: data.feedback,
        faceAnalysis: faceAnalysisResults
      }))

      setState(STATE.FEEDBACK)

      if (data.isComplete) {
        // Add final Q&A to history and show a "View Results" button (don't auto-redirect)
        setHistory((prev) => [
          ...prev,
          {
            question,
            answer: answer.trim(),
            feedback: data.feedback,
            questionNumber,
            faceAnalysis: faceAnalysisResults
          },
        ])
        setIsInterviewComplete(true)
      }
    } catch (err) {
      console.error('Evaluation error:', err)
      toast.error(err.message || 'Failed to evaluate answer')
      setState(STATE.ANSWERING)
    }
  }

  const nextQuestion = () => {
    // Immediately hide current feedback UI to avoid duplicate renders during transition
    setState(STATE.LOADING)

    // Add current Q&A to history before moving to next question
    if (currentQA && currentQA.feedback) {
      setHistory((prev) => [...prev, currentQA])
    }
    
    // Reset current state
    setCurrentQA(null)
    setFeedback(null)
    setAnswer('')
    setFaceAnalysisResults(null) // Reset face analysis for next question
    
    // Fetch next question
    fetchQuestion()
  }

  // Web Speech API — voice input
  const toggleVoice = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Speech recognition is not supported in your browser')
      return
    }

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => setIsListening(true)
    recognition.onend = () => setIsListening(false)
    recognition.onerror = () => {
      setIsListening(false)
      toast.error('Voice recognition error. Please try again.')
    }

    recognition.onresult = (event) => {
      let transcript = ''
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setAnswer(transcript)
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  // Keyboard shortcut: Ctrl+Enter to submit
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      if (state === STATE.ANSWERING) submitAnswer()
    }
  }

  // Handle face analysis completion
  const handleFaceAnalysisComplete = (results) => {
    console.log('Face analysis results:', results)
    setFaceAnalysisResults(results)
  }

  // Toggle webcam visibility
  const toggleWebcam = () => {
    setShowWebcam(!showWebcam)
  }

  const progress = ((questionNumber - 1) / totalQuestions) * 100

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-gray-950/90 backdrop-blur-xl border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-brand-600 rounded-lg flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-white text-sm hidden sm:block">InterviewAI</span>
          </div>

          {/* Progress bar */}
          <div className="flex-1 max-w-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
              <span>Question {Math.min(questionNumber, totalQuestions)} of {totalQuestions}</span>
            </div>
            <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Timer */}
          <div className="flex items-center gap-1.5 text-gray-400 text-sm">
            <Clock className="w-4 h-4" />
            <span className="font-mono">{formatTime(elapsed)}</span>
          </div>

          {/* Webcam Toggle */}
          <button
            onClick={toggleWebcam}
            className={clsx(
              'p-2 rounded-lg transition-all',
              showWebcam 
                ? 'bg-brand-600/20 text-brand-400' 
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-700'
            )}
            title={showWebcam ? 'Hide webcam' : 'Show webcam'}
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex gap-6 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* Chat area */}
        <div className="flex-1 space-y-6 overflow-y-auto">

          {/* Past Q&A history */}
          {history.map((item, index) => (
            <div key={`qa-${index}`} className="space-y-3 animate-fade-in">
              {/* AI question bubble */}
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Brain className="w-4 h-4 text-white" />
                </div>
                <div className="card p-4 max-w-2xl">
                  <p className="text-xs text-brand-400 font-medium mb-1">Question {item.questionNumber}</p>
                  <p className="text-gray-200 text-sm leading-relaxed">{item.question}</p>
                </div>
              </div>

              {/* User answer bubble */}
              <div className="flex gap-3 justify-end">
                <div className="bg-brand-600/20 border border-brand-600/30 rounded-2xl p-4 max-w-2xl">
                  <p className="text-gray-200 text-sm leading-relaxed">
                    {item.answer || <span className="text-gray-500 italic">No answer provided</span>}
                  </p>
                </div>
              </div>

              {/* Feedback card */}
              <FeedbackCard feedback={item.feedback} faceAnalysis={item.faceAnalysis} />
            </div>
          ))}

          {/* Current question */}
          {(state === STATE.LOADING || state === STATE.ANSWERING || state === STATE.EVALUATING) && (
            <div className="flex gap-3 animate-fade-in">
              <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <div className="card p-4 max-w-2xl">
                {state === STATE.LOADING ? (
                  <div className="flex items-center gap-2 text-gray-400">
                    <LoadingSpinner size="sm" />
                    <span className="text-sm">Generating question...</span>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-brand-400 font-medium mb-1">Question {questionNumber}</p>
                    <p className="text-gray-200 text-sm leading-relaxed">{question}</p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Current user answer (when evaluating) */}
          {state === STATE.EVALUATING && answer && (
            <div className="flex gap-3 justify-end animate-fade-in">
              <div className="bg-brand-600/20 border border-brand-600/30 rounded-2xl p-4 max-w-2xl">
                <p className="text-gray-200 text-sm">{answer}</p>
              </div>
            </div>
          )}

          {/* Evaluating indicator */}
          {state === STATE.EVALUATING && (
            <div className="flex gap-3 animate-fade-in">
              <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-2 text-gray-400">
                  <LoadingSpinner size="sm" />
                  <span className="text-sm">Evaluating your answer...</span>
                </div>
              </div>
            </div>
          )}

          {/* Feedback for current question */}
          {state === STATE.FEEDBACK && feedback && (
            <div className="animate-slide-up">
              <FeedbackCard feedback={feedback} faceAnalysis={faceAnalysisResults} />
              <div className="mt-4 flex justify-end">
                <button
                  onClick={isInterviewComplete ? () => navigate(`/results/${interviewId}`) : nextQuestion}
                  disabled={state !== STATE.FEEDBACK}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isInterviewComplete ? 'View Results' : 'Next Question'} <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Complete state */}
          {state === STATE.COMPLETE && (
            <div className="card p-8 text-center animate-slide-up">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-emerald-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Interview Complete!</h2>
              <p className="text-gray-400 mb-4">Redirecting to your results...</p>
              <LoadingSpinner className="mx-auto" />
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Webcam Sidebar */}
        {showWebcam && (
          <div className="w-80 flex-shrink-0">
            <div className="sticky top-20">
              <WebcamAnalysis
                isActive={state === STATE.ANSWERING}
                onAnalysisComplete={handleFaceAnalysisComplete}
                showPreview={true}
                className="mb-4"
              />
              
              {/* Show face analysis results for current answer */}
              {faceAnalysisResults && state === STATE.FEEDBACK && (
                <FaceAnalysisResults results={faceAnalysisResults} />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Input area */}
      {state === STATE.ANSWERING && (
        <div className="sticky bottom-0 bg-gray-950/90 backdrop-blur-xl border-t border-gray-800">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your answer here... (Ctrl+Enter to submit)"
                rows={3}
                className="input resize-none pr-24 text-sm leading-relaxed"
                aria-label="Your answer"
              />
              <div className="absolute right-3 bottom-3 flex items-center gap-2">
                {/* Voice input button */}
                <button
                  onClick={toggleVoice}
                  className={clsx(
                    'p-2 rounded-lg transition-all',
                    isListening
                      ? 'bg-red-500/20 text-red-400 animate-pulse-slow'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-gray-700'
                  )}
                  title={isListening ? 'Stop recording' : 'Start voice input'}
                  aria-label={isListening ? 'Stop recording' : 'Start voice input'}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                {/* Submit button */}
                <button
                  onClick={submitAnswer}
                  disabled={!answer.trim() || state !== STATE.ANSWERING}
                  className="p-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Submit answer (Ctrl+Enter)"
                  aria-label="Submit answer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-2 text-right">
              {isListening && <span className="text-red-400 mr-2">● Recording...</span>}
              Ctrl+Enter to submit
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// Feedback card component
function FeedbackCard({ feedback, faceAnalysis }) {
  const [showAnswer, setShowAnswer] = useState(false)

  if (!feedback) return null

  return (
    <div className="card p-5 border-l-4 border-l-brand-500 animate-slide-up">
      {/* Score */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-gray-400">AI Feedback</span>
        <ScoreBadge score={feedback.score} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {/* Strengths */}
        {feedback.strengths?.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold uppercase tracking-wide mb-2">
              <CheckCircle className="w-3.5 h-3.5" />
              Strengths
            </div>
            <ul className="space-y-1">
              {feedback.strengths.map((s, i) => (
                <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span> {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Weaknesses */}
        {feedback.weaknesses?.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-red-400 text-xs font-semibold uppercase tracking-wide mb-2">
              <XCircle className="w-3.5 h-3.5" />
              Weaknesses
            </div>
            <ul className="space-y-1">
              {feedback.weaknesses.map((w, i) => (
                <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">•</span> {w}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Face Analysis Results */}
      {faceAnalysis && (
        <div className="mb-4">
          <FaceAnalysisResults results={faceAnalysis} />
        </div>
      )}

      {/* Improvement tip */}
      {feedback.improvement && (
        <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-3 mb-3">
          <div className="flex items-center gap-1.5 text-yellow-400 text-xs font-semibold uppercase tracking-wide mb-1">
            <TrendingUp className="w-3.5 h-3.5" />
            How to improve
          </div>
          <p className="text-sm text-gray-300">{feedback.improvement}</p>
        </div>
      )}

      {/* Model answer toggle */}
      {feedback.correct_answer && (
        <div>
          <button
            onClick={() => setShowAnswer(!showAnswer)}
            className="flex items-center gap-1.5 text-brand-400 text-xs font-medium hover:text-brand-300 transition-colors"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {showAnswer ? 'Hide' : 'Show'} model answer
          </button>
          {showAnswer && (
            <div className="mt-2 bg-brand-600/5 border border-brand-600/20 rounded-xl p-3 animate-fade-in">
              <p className="text-sm text-gray-300 leading-relaxed">{feedback.correct_answer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
