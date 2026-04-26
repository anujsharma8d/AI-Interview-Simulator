import * as faceapi from 'face-api.js'

class FaceAnalysisService {
  constructor() {
    this.isInitialized = false
    this.isAnalyzing = false
    this.analysisInterval = null
    this.videoElement = null
    this.canvas = null
    this.currentFrameData = null // Store current frame analysis for real-time updates
    this.metrics = {
      totalFrames: 0,
      facesDetected: 0,
      eyeContactFrames: 0,
      expressions: {
        neutral: 0,
        happy: 0,
        sad: 0,
        angry: 0,
        fearful: 0,
        disgusted: 0,
        surprised: 0
      },
      confidenceScores: [],
      startTime: null,
      endTime: null
    }
  }

  async initialize() {
    if (this.isInitialized) return true

    try {
      // Load face-api.js models with better error handling
      const MODEL_URL = '/models'
      
      console.log('Loading face analysis models...')
      
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
      ])

      this.isInitialized = true
      console.log('✅ Face analysis models loaded successfully')
      return true
    } catch (error) {
      console.error('❌ Failed to load face analysis models:', error)
      console.error('Make sure model files are in public/models/ directory')
      return false
    }
  }

  async setupWebcam(videoElement, canvasElement) {
    try {
      this.videoElement = videoElement
      this.canvas = canvasElement

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      })

      videoElement.srcObject = stream
      
      return new Promise((resolve) => {
        videoElement.onloadedmetadata = () => {
          // Set canvas dimensions to match video
          canvasElement.width = videoElement.videoWidth
          canvasElement.height = videoElement.videoHeight
          resolve(true)
        }
      })
    } catch (error) {
      console.error('Failed to setup webcam:', error)
      throw new Error('Camera access denied or not available')
    }
  }

  startAnalysis() {
    if (!this.isInitialized || !this.videoElement || this.isAnalyzing) {
      return false
    }

    this.isAnalyzing = true
    this.resetMetrics()
    this.metrics.startTime = Date.now()

    // Run analysis every 200ms for better responsiveness
    this.analysisInterval = setInterval(() => {
      this.analyzeFrame()
    }, 200)

    console.log('Face analysis started')
    return true
  }

  stopAnalysis() {
    if (!this.isAnalyzing) return null

    this.isAnalyzing = false
    this.metrics.endTime = Date.now()

    if (this.analysisInterval) {
      clearInterval(this.analysisInterval)
      this.analysisInterval = null
    }

    console.log('Face analysis stopped')
    return this.getAnalysisResults()
  }

  async analyzeFrame() {
    if (!this.videoElement || !this.isAnalyzing) return

    try {
      const detections = await faceapi
        .detectAllFaces(this.videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceExpressions()

      this.metrics.totalFrames++

      if (detections.length > 0) {
        this.metrics.facesDetected++
        const detection = detections[0] // Use first face detected

        // Analyze expressions with better threshold
        const expressions = detection.expressions
        const dominantExpression = this.getDominantExpression(expressions)
        this.metrics.expressions[dominantExpression]++

        // Store current frame data for real-time updates
        this.currentFrameData = {
          faceDetected: true,
          expressions: expressions,
          dominantExpression: dominantExpression,
          landmarks: detection.landmarks,
          confidence: this.calculateConfidence(expressions),
          eyeContact: this.analyzeEyeContact(detection.landmarks)
        }

        // Debug logging (remove in production)
        if (this.metrics.totalFrames % 25 === 0) { // Log every 25 frames (every 5 seconds at 200ms intervals)
          console.log('Face Analysis Debug:', {
            expression: dominantExpression,
            confidence: Math.round(this.currentFrameData.confidence),
            eyeContact: this.currentFrameData.eyeContact,
            expressionScores: Object.entries(expressions)
              .map(([expr, score]) => `${expr}: ${Math.round(score * 100)}%`)
              .join(', ')
          })
        }

        // Analyze eye contact
        if (this.currentFrameData.eyeContact) {
          this.metrics.eyeContactFrames++
        }

        // Store confidence score
        this.metrics.confidenceScores.push(this.currentFrameData.confidence)

        // Draw overlay if canvas is available
        this.drawOverlay(detection)
      } else {
        // No face detected
        this.currentFrameData = {
          faceDetected: false,
          expressions: {},
          dominantExpression: 'neutral',
          landmarks: null,
          confidence: 0,
          eyeContact: false
        }
      }
    } catch (error) {
      console.error('Frame analysis error:', error)
      this.currentFrameData = {
        faceDetected: false,
        expressions: {},
        dominantExpression: 'neutral',
        landmarks: null,
        confidence: 0,
        eyeContact: false
      }
    }
  }

  getDominantExpression(expressions) {
    let maxExpression = 'neutral'
    let maxValue = 0

    Object.entries(expressions).forEach(([expression, value]) => {
      if (value > maxValue && value > 0.05) { // Lower threshold for more sensitivity
        maxValue = value
        maxExpression = expression
      }
    })

    // If no expression meets the threshold, return the highest one anyway
    if (maxValue === 0) {
      Object.entries(expressions).forEach(([expression, value]) => {
        if (value > maxValue) {
          maxValue = value
          maxExpression = expression
        }
      })
    }

    return maxExpression
  }

  analyzeEyeContact(landmarks) {
    if (!landmarks) return false
    
    // Get eye landmarks
    const leftEye = landmarks.getLeftEye()
    const rightEye = landmarks.getRightEye()
    const nose = landmarks.getNose()

    if (!leftEye || !rightEye || !nose) return false

    // Calculate eye centers
    const leftEyeCenter = this.getCenter(leftEye)
    const rightEyeCenter = this.getCenter(rightEye)
    const noseCenter = this.getCenter(nose)

    // Calculate face angle based on eye positions
    const eyeDistance = Math.abs(leftEyeCenter.x - rightEyeCenter.x)
    const eyeYDiff = Math.abs(leftEyeCenter.y - rightEyeCenter.y)
    
    // Face is roughly facing forward if eyes are level and at expected distance
    const isLevelFace = eyeYDiff < 15 // Eyes should be roughly level
    const isProperDistance = eyeDistance > 60 && eyeDistance < 120 // Reasonable eye distance
    
    // Additional check: nose should be roughly centered between eyes
    const noseCenterX = (leftEyeCenter.x + rightEyeCenter.x) / 2
    const noseOffset = Math.abs(noseCenter.x - noseCenterX)
    const isCenteredNose = noseOffset < 20

    return isLevelFace && isProperDistance && isCenteredNose
  }

  getCenter(points) {
    const sum = points.reduce((acc, point) => ({
      x: acc.x + point.x,
      y: acc.y + point.y
    }), { x: 0, y: 0 })

    return {
      x: sum.x / points.length,
      y: sum.y / points.length
    }
  }

  calculateConfidence(expressions) {
    // Calculate confidence based on expressions with better weighting
    const positiveExpressions = ['happy', 'surprised']
    const negativeExpressions = ['fearful', 'sad', 'angry', 'disgusted']
    
    let positiveScore = 0
    let negativeScore = 0
    
    positiveExpressions.forEach(expr => {
      positiveScore += expressions[expr] || 0
    })
    
    negativeExpressions.forEach(expr => {
      negativeScore += expressions[expr] || 0
    })
    
    const neutralScore = expressions.neutral || 0
    
    // Base confidence starts at 50 (neutral)
    let confidence = 50
    
    // Add positive emotions (up to +40)
    confidence += positiveScore * 40
    
    // Subtract negative emotions (up to -30)
    confidence -= negativeScore * 30
    
    // Neutral is slightly positive (+10)
    confidence += neutralScore * 10
    
    // Ensure confidence is between 0 and 100
    return Math.max(0, Math.min(100, confidence))
  }

  drawOverlay(detection) {
    if (!this.canvas) return

    const ctx = this.canvas.getContext('2d')
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)

    // Draw face bounding box
    const box = detection.detection.box
    ctx.strokeStyle = '#6366f1'
    ctx.lineWidth = 2
    ctx.strokeRect(box.x, box.y, box.width, box.height)

    // Draw expression label with confidence
    const expressions = detection.expressions
    const dominantExpression = this.getDominantExpression(expressions)
    const confidence = Math.round(expressions[dominantExpression] * 100)

    // Color code based on confidence level
    let textColor = '#6366f1'
    if (confidence > 70) textColor = '#10b981' // Green for high confidence
    else if (confidence < 30) textColor = '#ef4444' // Red for low confidence

    ctx.fillStyle = textColor
    ctx.font = 'bold 14px Arial'
    ctx.fillText(`${dominantExpression} (${confidence}%)`, box.x, box.y - 10)

    // Draw eye contact indicator
    if (this.currentFrameData && this.currentFrameData.eyeContact) {
      ctx.fillStyle = '#10b981'
      ctx.font = '12px Arial'
      ctx.fillText('👁 Eye Contact', box.x, box.y + box.height + 20)
    }

    // Draw confidence bar
    const barWidth = box.width
    const barHeight = 4
    const barX = box.x
    const barY = box.y + box.height + 5

    // Background bar
    ctx.fillStyle = '#374151'
    ctx.fillRect(barX, barY, barWidth, barHeight)

    // Confidence bar
    const confidenceWidth = (barWidth * confidence) / 100
    ctx.fillStyle = textColor
    ctx.fillRect(barX, barY, confidenceWidth, barHeight)
  }

  getAnalysisResults() {
    const duration = this.metrics.endTime - this.metrics.startTime
    const faceDetectionRate = this.metrics.totalFrames > 0 
      ? (this.metrics.facesDetected / this.metrics.totalFrames) * 100 
      : 0
    
    const eyeContactRate = this.metrics.facesDetected > 0 
      ? (this.metrics.eyeContactFrames / this.metrics.facesDetected) * 100 
      : 0

    const avgConfidence = this.metrics.confidenceScores.length > 0
      ? this.metrics.confidenceScores.reduce((a, b) => a + b, 0) / this.metrics.confidenceScores.length
      : 0

    // Calculate dominant expression
    const totalExpressions = Object.values(this.metrics.expressions).reduce((a, b) => a + b, 0)
    const expressionPercentages = {}
    Object.entries(this.metrics.expressions).forEach(([expr, count]) => {
      expressionPercentages[expr] = totalExpressions > 0 ? (count / totalExpressions) * 100 : 0
    })

    const dominantExpression = Object.entries(expressionPercentages)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'neutral'

    return {
      duration: Math.round(duration / 1000), // seconds
      faceDetectionRate: Math.round(faceDetectionRate),
      eyeContactRate: Math.round(eyeContactRate),
      averageConfidence: Math.round(avgConfidence),
      dominantExpression,
      expressionBreakdown: expressionPercentages,
      totalFrames: this.metrics.totalFrames,
      facesDetected: this.metrics.facesDetected,
      summary: this.generateSummary(faceDetectionRate, eyeContactRate, avgConfidence, dominantExpression)
    }
  }

  // New method to get current real-time data
  getCurrentFrameData() {
    return this.currentFrameData || {
      faceDetected: false,
      expressions: {},
      dominantExpression: 'neutral',
      confidence: 0,
      eyeContact: false
    }
  }

  generateSummary(faceDetectionRate, eyeContactRate, avgConfidence, dominantExpression) {
    let summary = []

    // Face detection feedback
    if (faceDetectionRate < 70) {
      summary.push("Try to stay centered in the camera frame")
    } else if (faceDetectionRate > 90) {
      summary.push("Excellent camera positioning")
    }

    // Eye contact feedback
    if (eyeContactRate < 40) {
      summary.push("Work on maintaining eye contact with the camera")
    } else if (eyeContactRate > 70) {
      summary.push("Great eye contact throughout the response")
    }

    // Confidence feedback
    if (avgConfidence < 30) {
      summary.push("You appeared nervous - try to relax and speak confidently")
    } else if (avgConfidence > 70) {
      summary.push("You displayed strong confidence")
    }

    // Expression feedback
    if (dominantExpression === 'fearful' || dominantExpression === 'sad') {
      summary.push("Try to maintain a more positive facial expression")
    } else if (dominantExpression === 'happy' || dominantExpression === 'neutral') {
      summary.push("Good facial expressions maintained throughout")
    }

    return summary.length > 0 ? summary : ["Your non-verbal communication looks good"]
  }

  resetMetrics() {
    this.metrics = {
      totalFrames: 0,
      facesDetected: 0,
      eyeContactFrames: 0,
      expressions: {
        neutral: 0,
        happy: 0,
        sad: 0,
        angry: 0,
        fearful: 0,
        disgusted: 0,
        surprised: 0
      },
      confidenceScores: [],
      startTime: null,
      endTime: null
    }
    this.currentFrameData = null
  }

  cleanup() {
    this.stopAnalysis()
    
    if (this.videoElement && this.videoElement.srcObject) {
      const tracks = this.videoElement.srcObject.getTracks()
      tracks.forEach(track => track.stop())
      this.videoElement.srcObject = null
    }
  }
}

// Export singleton instance
export const faceAnalysisService = new FaceAnalysisService()
export default faceAnalysisService