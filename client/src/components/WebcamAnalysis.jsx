import { useState, useEffect, useRef } from 'react'
import { Camera, CameraOff, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react'
import clsx from 'clsx'
import faceAnalysisService from '../lib/faceAnalysis'

export default function WebcamAnalysis({ 
  isActive, 
  onAnalysisComplete, 
  showPreview = true,
  className = '' 
}) {
  const [isInitialized, setIsInitialized] = useState(false)
  const [isWebcamActive, setIsWebcamActive] = useState(false)
  const [error, setError] = useState(null)
  const [realTimeMetrics, setRealTimeMetrics] = useState({
    faceDetected: false,
    eyeContact: false,
    expression: 'neutral',
    confidence: 0
  })

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const metricsIntervalRef = useRef(null)

  // Initialize face analysis on mount
  useEffect(() => {
    const initializeFaceAnalysis = async () => {
      try {
        const success = await faceAnalysisService.initialize()
        if (success) {
          setIsInitialized(true)
        } else {
          setError('Failed to load face analysis models')
        }
      } catch (err) {
        setError('Face analysis initialization failed')
        console.error('Face analysis init error:', err)
      }
    }

    initializeFaceAnalysis()
  }, [])

  // Setup webcam when component becomes active
  useEffect(() => {
    if (isActive && isInitialized && !isWebcamActive) {
      setupWebcam()
    }
  }, [isActive, isInitialized])

  // Start/stop analysis based on isActive prop
  useEffect(() => {
    if (isActive && isWebcamActive) {
      startAnalysis()
    } else if (!isActive && isWebcamActive) {
      stopAnalysis()
    }

    return () => {
      if (isWebcamActive) {
        stopAnalysis()
      }
    }
  }, [isActive, isWebcamActive])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      faceAnalysisService.cleanup()
      if (metricsIntervalRef.current) {
        clearInterval(metricsIntervalRef.current)
      }
    }
  }, [])

  const setupWebcam = async () => {
    try {
      setError(null)
      await faceAnalysisService.setupWebcam(videoRef.current, canvasRef.current)
      setIsWebcamActive(true)
    } catch (err) {
      setError(err.message)
      console.error('Webcam setup error:', err)
    }
  }

  const startAnalysis = () => {
    const success = faceAnalysisService.startAnalysis()
    if (success) {
      // Start real-time metrics updates more frequently for responsiveness
      metricsIntervalRef.current = setInterval(updateRealTimeMetrics, 200) // Update every 200ms
    }
  }

  const stopAnalysis = () => {
    const results = faceAnalysisService.stopAnalysis()
    
    if (metricsIntervalRef.current) {
      clearInterval(metricsIntervalRef.current)
      metricsIntervalRef.current = null
    }

    if (results && onAnalysisComplete) {
      onAnalysisComplete(results)
    }
  }

  const updateRealTimeMetrics = () => {
    // Get current frame data from face analysis service
    const currentData = faceAnalysisService.getCurrentFrameData()
    
    if (currentData) {
      setRealTimeMetrics({
        faceDetected: currentData.faceDetected,
        eyeContact: currentData.eyeContact,
        expression: currentData.dominantExpression,
        confidence: Math.round(currentData.confidence)
      })
    } else {
      // Fallback to default state if no current data
      setRealTimeMetrics({
        faceDetected: false,
        eyeContact: false,
        expression: 'neutral',
        confidence: 0
      })
    }
  }

  if (!showPreview) {
    return null
  }

  return (
    <div className={clsx('relative', className)}>
      {/* Video Preview */}
      <div className="relative bg-gray-900 rounded-xl overflow-hidden border border-gray-700">
        {/* Video Element */}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={clsx(
            'w-full h-48 object-cover',
            !isWebcamActive && 'hidden'
          )}
        />
        
        {/* Canvas Overlay for face detection visualization */}
        <canvas
          ref={canvasRef}
          className={clsx(
            'absolute top-0 left-0 w-full h-48 pointer-events-none',
            !isWebcamActive && 'hidden'
          )}
        />

        {/* Placeholder when webcam is not active */}
        {!isWebcamActive && (
          <div className="w-full h-48 flex items-center justify-center">
            <div className="text-center">
              <CameraOff className="w-8 h-8 text-gray-500 mx-auto mb-2" />
              <p className="text-sm text-gray-500">
                {error ? 'Camera unavailable' : 'Camera initializing...'}
              </p>
            </div>
          </div>
        )}

        {/* Status Indicator */}
        <div className="absolute top-3 right-3">
          {isActive && isWebcamActive ? (
            <div className="flex items-center gap-1 bg-red-500/20 text-red-400 px-2 py-1 rounded-full text-xs">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Recording
            </div>
          ) : isWebcamActive ? (
            <div className="flex items-center gap-1 bg-green-500/20 text-green-400 px-2 py-1 rounded-full text-xs">
              <Camera className="w-3 h-3" />
              Ready
            </div>
          ) : null}
        </div>

        {/* Error Message */}
        {error && (
          <div className="absolute inset-0 bg-gray-900/90 flex items-center justify-center">
            <div className="text-center p-4">
              <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <p className="text-sm text-red-400 mb-2">{error}</p>
              <button
                onClick={setupWebcam}
                className="text-xs text-brand-400 hover:text-brand-300"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Real-time Metrics */}
      {isActive && isWebcamActive && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          {/* Face Detection */}
          <div className={clsx(
            'flex items-center gap-1.5 px-2 py-1 rounded-lg',
            realTimeMetrics.faceDetected 
              ? 'bg-green-500/10 text-green-400' 
              : 'bg-red-500/10 text-red-400'
          )}>
            {realTimeMetrics.faceDetected ? (
              <CheckCircle className="w-3 h-3" />
            ) : (
              <AlertCircle className="w-3 h-3" />
            )}
            Face {realTimeMetrics.faceDetected ? 'Detected' : 'Not Found'}
          </div>

          {/* Eye Contact */}
          <div className={clsx(
            'flex items-center gap-1.5 px-2 py-1 rounded-lg',
            realTimeMetrics.eyeContact 
              ? 'bg-green-500/10 text-green-400' 
              : 'bg-yellow-500/10 text-yellow-400'
          )}>
            {realTimeMetrics.eyeContact ? (
              <Eye className="w-3 h-3" />
            ) : (
              <EyeOff className="w-3 h-3" />
            )}
            Eye Contact
          </div>

          {/* Expression */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-blue-500/10 text-blue-400">
            <span className="capitalize">{realTimeMetrics.expression}</span>
          </div>

          {/* Confidence */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-purple-500/10 text-purple-400">
            Confidence: {realTimeMetrics.confidence}%
          </div>
        </div>
      )}
    </div>
  )
}